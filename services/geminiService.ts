import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ExtractedTable } from "../types";

const GEMINI_API_KEY = process.env.API_KEY || '';

// Initialize the client
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

/**
 * Extracts tabular data from a PDF file provided as a base64 string.
 */
export const extractDataFromPdf = async (base64Pdf: string): Promise<AnalysisResult> => {
  if (!GEMINI_API_KEY) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }

  const modelId = "gemini-2.5-flash"; // Excellent for speed and extraction tasks

  // Define schema with 2D array for rows to satisfy API strictness on Object properties
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      overallSummary: {
        type: Type.STRING,
        description: "A brief executive summary of the data found in the PDF.",
      },
      tables: {
        type: Type.ARRAY,
        description: "List of tables extracted from the document.",
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A descriptive title for the table." },
            headers: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Column headers for the table."
            },
            rows: {
              type: Type.ARRAY,
              description: "Data rows as arrays of strings. Each inner array corresponds to a row, in the same order as headers.",
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING
                }
              }
            },
            summary: { type: Type.STRING, description: "Brief insight about this specific table." }
          },
          required: ["title", "headers", "rows"]
        }
      }
    },
    required: ["tables", "overallSummary"]
  };

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64Pdf
            }
          },
          {
            text: `Extract all tabular data from this PDF into a structured JSON format suitable for Excel export. 
            Analyze the content to identify headers correctly. 
            For the 'rows' property, strictly output a 2D array of strings (an array of arrays), where each inner array is a row of values matching the headers.
            If a value is numeric, output it as a string representation of the number (e.g. "1200.50").
            Clean up any OCR artifacts. 
            Provide a summary for the whole document and for each table.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "You are a specialized data extraction AI. Your goal is to perfectly transcribe tables from PDFs into JSON.",
        temperature: 0.1, // Low temperature for factual extraction
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data returned from AI.");

    const parsedData = JSON.parse(text);
    
    // Post-process to ensure IDs exist and convert 2D array rows to Objects
    const processedTables: ExtractedTable[] = parsedData.tables.map((table: any, index: number) => {
      const headers = table.headers || [];
      const rawRows = table.rows || []; // This is string[][]

      // Transform string[][] to Record<string, any>[]
      const objectRows = rawRows.map((rowValues: string[]) => {
        const rowObj: Record<string, string | number> = {};
        
        headers.forEach((header: string, i: number) => {
          let val = rowValues[i];
          if (val === undefined || val === null) val = "";
          
          // Heuristic: If it has letters, treat as string. If not, try to parse as number.
          if (/[a-zA-Z]/.test(val)) {
            rowObj[header] = val;
          } else {
             // Try to clean and parse number for charts (remove currency symbols, commas, spaces)
             const cleanVal = String(val).replace(/[^0-9.\-]/g, '');
             const numVal = Number(cleanVal);
             
             if (!isNaN(numVal) && cleanVal !== '') {
               rowObj[header] = numVal;
             } else {
               rowObj[header] = val;
             }
          }
        });
        return rowObj;
      });

      return {
        id: `table-${index}-${Date.now()}`,
        title: table.title || `Table ${index + 1}`,
        headers: headers,
        rows: objectRows,
        summary: table.summary
      };
    });

    return {
      overallSummary: parsedData.overallSummary,
      tables: processedTables
    };

  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw new Error("Failed to analyze the PDF. It might be too large or the format is unsupported.");
  }
};