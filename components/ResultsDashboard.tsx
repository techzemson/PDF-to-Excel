import React, { useState, useMemo } from 'react';
import { AnalysisResult, ExtractedTable, ChartDataPoint } from '../types';
import { 
  BarChart as BarChartIcon, 
  Table as TableIcon, 
  Download, 
  Copy, 
  ChevronDown, 
  ChevronUp, 
  PieChart as PieChartIcon, 
  FileJson,
  FileSpreadsheet,
  BrainCircuit,
  BookOpen,
  CheckCircle2,
  FileType
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';

interface ResultsDashboardProps {
  data: AnalysisResult;
  onReset: () => void;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ data, onReset }) => {
  const [activeTab, setActiveTab] = useState<'tables' | 'charts' | 'docs'>('tables');
  const [expandedTableId, setExpandedTableId] = useState<string | null>(data.tables[0]?.id || null);

  // Helper to extract chartable data from the first table found
  const chartData = useMemo(() => {
    const table = data.tables[0];
    if (!table || table.rows.length === 0) return [];

    // Find first string column (categories) and first number column (values)
    const headers = table.headers;
    if (headers.length < 2) return [];

    // Simple heuristic: First header is label, try to find a numeric header
    let labelKey = headers[0]; // fallback
    let valueKey = headers[1]; // fallback

    // Attempt to be smarter: find keys in the first row
    const firstRow = table.rows[0];
    const keys = Object.keys(firstRow);
    
    // Check if any value is numeric
    const numberKey = keys.find(k => typeof firstRow[k] === 'number');
    if (numberKey) valueKey = numberKey;

    if (!numberKey) return []; // No numeric data to chart

    return table.rows.map(row => ({
      name: String(row[labelKey] || row[headers[0]] || 'Unknown').substring(0, 15),
      value: Number(row[valueKey] || 0)
    })).filter(d => !isNaN(d.value) && d.value > 0).slice(0, 10); // Top 10 positive values
  }, [data]);

  const downloadCSV = (table: ExtractedTable) => {
    const headerRow = table.headers.join(',');
    const rows = table.rows.map(row => {
      // Ensure we map values based on headers order if possible, or object values
      // Best effort mapping based on table.headers matching keys
      return table.headers.map(header => {
        // Find key that loosely matches header or just use the header itself if it is the key
        const val = row[header] ?? Object.values(row)[table.headers.indexOf(header)] ?? '';
        // Escape quotes
        const stringVal = String(val).replace(/"/g, '""');
        return `"${stringVal}"`;
      }).join(',');
    });
    
    const csvContent = "data:text/csv;charset=utf-8," + [headerRow, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${table.title.replace(/\s+/g, '_')}_converted.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllCSV = () => {
    let csvContent = "";
    data.tables.forEach(table => {
        csvContent += `"${table.title}"\n`;
        csvContent += table.headers.map(h => `"${h}"`).join(",") + "\n";
        table.rows.forEach(row => {
             csvContent += table.headers.map(header => {
                const val = row[header] ?? Object.values(row)[table.headers.indexOf(header)] ?? '';
                const stringVal = String(val).replace(/"/g, '""');
                return `"${stringVal}"`;
             }).join(",") + "\n";
        });
        csvContent += "\n\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "complete_extraction.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllExcel = () => {
    // Generates an Excel 2003 XML (SpreadsheetML) file which supports multiple worksheets
    let xmlContent = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Bottom"/>
   <Borders/>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>
  <Style ss:ID="Header">
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>
   <Interior ss:Color="#3b82f6" ss:Pattern="Solid"/>
  </Style>
 </Styles>`;

    data.tables.forEach((table, index) => {
      // Worksheet name length limit is 31 chars and no invalid chars
      let sheetName = table.title.replace(/[\\/?*\[\]]/g, ' ').substring(0, 30) || `Sheet ${index + 1}`;

      xmlContent += `
 <Worksheet ss:Name="${sheetName}">
  <Table>
   <Row>`;
     table.headers.forEach(header => {
       xmlContent += `
    <Cell ss:StyleID="Header"><Data ss:Type="String">${header}</Data></Cell>`;
     });
     xmlContent += `
   </Row>`;

     table.rows.forEach(row => {
       xmlContent += `
   <Row>`;
       table.headers.forEach((header, colIdx) => {
         const val = row[header] ?? Object.values(row)[colIdx] ?? '';
         const type = typeof val === 'number' ? 'Number' : 'String';
         xmlContent += `
    <Cell><Data ss:Type="${type}">${val}</Data></Cell>`;
       });
       xmlContent += `
   </Row>`;
     });

     xmlContent += `
  </Table>
 </Worksheet>`;
    });

    xmlContent += `
</Workbook>`;

    const blob = new Blob([xmlContent], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "complete_extraction.xls";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", dataStr);
    link.setAttribute("download", "extracted_data.json");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (table: ExtractedTable) => {
    const text = [
      table.headers.join('\t'),
      ...table.rows.map(row => Object.values(row).join('\t'))
    ].join('\n');
    navigator.clipboard.writeText(text);
    alert('Table copied to clipboard!');
  };

  return (
    <div className="animate-fade-in w-full max-w-6xl mx-auto pb-20">
      {/* Header Actions */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-800">Extraction Complete</h2>
          <p className="text-slate-500 mt-1">Found {data.tables.length} tables in your document.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={onReset}
            className="px-4 py-2 text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium transition-colors"
          >
            Upload New
          </button>
          
          <button 
            onClick={downloadAllCSV}
            className="flex items-center gap-2 px-4 py-2 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 rounded-lg font-medium transition-colors"
          >
            <FileType size={18} className="text-green-600" />
            Export All CSV
          </button>

          <button 
            onClick={downloadAllExcel}
            className="flex items-center gap-2 px-4 py-2 text-white bg-brand-600 hover:bg-brand-700 border border-brand-700 rounded-lg font-medium transition-all shadow-sm hover:shadow-md"
          >
            <FileSpreadsheet size={18} />
            Export All Excel
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-8">
        <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
          <BrainCircuit className="text-brand-500" size={20} />
          AI Executive Summary
        </h3>
        <p className="text-slate-600 leading-relaxed">{data.overallSummary}</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveTab('tables')}
          className={`px-6 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'tables' 
              ? 'border-brand-500 text-brand-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <TableIcon size={18} />
          Data Tables
        </button>
        <button
          onClick={() => setActiveTab('charts')}
          className={`px-6 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'charts' 
              ? 'border-brand-500 text-brand-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <BarChartIcon size={18} />
          Visual Insights
        </button>
        <button
          onClick={() => setActiveTab('docs')}
          className={`px-6 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'docs' 
              ? 'border-brand-500 text-brand-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <BookOpen size={18} />
          Documentation
        </button>
      </div>

      {/* Content */}
      <div className="space-y-8 min-h-[400px]">
        {activeTab === 'tables' && (
          <div className="space-y-6 animate-fade-in">
            {data.tables.map((table) => (
              <div 
                key={table.id} 
                className={`bg-white rounded-xl shadow-sm border transition-all duration-300 ${
                  expandedTableId === table.id ? 'border-brand-200 ring-2 ring-brand-50' : 'border-slate-200'
                }`}
              >
                {/* Table Header */}
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 rounded-t-xl"
                  onClick={() => setExpandedTableId(expandedTableId === table.id ? null : table.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-brand-100 rounded-lg text-brand-600">
                      <TableIcon size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">{table.title}</h4>
                      <p className="text-xs text-slate-500">{table.rows.length} rows • {table.headers.length} columns</p>
                    </div>
                  </div>
                  {expandedTableId === table.id ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
                </div>

                {/* Table Content */}
                {expandedTableId === table.id && (
                  <div className="border-t border-slate-200">
                    {/* Toolbar */}
                    <div className="px-4 py-3 bg-slate-50 flex justify-between items-center border-b border-slate-200 flex-wrap gap-2">
                      <p className="text-sm text-slate-500 italic truncate max-w-lg">{table.summary}</p>
                      <div className="flex gap-2">
                        <button 
                          onClick={(e) => { e.stopPropagation(); copyToClipboard(table); }}
                          className="p-2 text-slate-600 hover:bg-white rounded-md border border-transparent hover:border-slate-200 hover:shadow-sm transition-all"
                          title="Copy to Clipboard"
                        >
                          <Copy size={16} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); downloadCSV(table); }}
                          className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-600 text-sm font-medium rounded-md hover:bg-slate-50 hover:text-green-600 transition-colors shadow-sm"
                        >
                          <FileSpreadsheet size={16} />
                          <span className="hidden sm:inline">Export This Table</span>
                        </button>
                      </div>
                    </div>

                    {/* Data Grid */}
                    <div className="overflow-x-auto scrollbar-thin max-h-[500px]">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 z-10 shadow-sm">
                          <tr>
                            <th className="px-6 py-3 w-12 text-center bg-slate-50">#</th>
                            {table.headers.map((header, idx) => (
                              <th key={idx} className="px-6 py-3 font-semibold tracking-wider whitespace-nowrap bg-slate-50">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {table.rows.map((row, rowIdx) => (
                            <tr key={rowIdx} className="hover:bg-brand-50/30 transition-colors group">
                              <td className="px-6 py-4 text-center text-slate-400 text-xs font-mono group-hover:text-brand-400">
                                {rowIdx + 1}
                              </td>
                              {table.headers.map((header, colIdx) => (
                                <td key={colIdx} className="px-6 py-4 whitespace-nowrap text-slate-700">
                                  {/* Access by key if possible, else index */}
                                  {String(row[header] ?? Object.values(row)[colIdx] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'charts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in">
            {chartData.length > 0 ? (
              <>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <h4 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <BarChartIcon className="text-brand-500" size={20} />
                    Data Distribution
                  </h4>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{fontSize: 12, fill: '#64748b'}} interval={0} height={60} tickMargin={10} />
                        <YAxis tick={{fontSize: 12, fill: '#64748b'}} />
                        <RechartsTooltip 
                          contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                        />
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <h4 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <PieChartIcon className="text-purple-500" size={20} />
                    Proportional View
                  </h4>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                        <Legend wrapperStyle={{paddingTop: '20px'}} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            ) : (
              <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                <BarChartIcon className="w-12 h-12 text-slate-300 mb-4" />
                <h3 className="text-lg font-medium text-slate-700">No chartable data found</h3>
                <p className="text-slate-500 max-w-sm mt-2">The AI couldn't find enough numeric data in the first table to generate meaningful charts automatically.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'docs' && (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 mb-6">How to use PDF to Excel AI</h3>
            
            <div className="grid md:grid-cols-2 gap-12">
              <div className="space-y-8">
                <div>
                  <h4 className="text-lg font-semibold text-brand-600 mb-2 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-sm font-bold">1</span>
                    Upload Document
                  </h4>
                  <p className="text-slate-600 pl-11">
                    Simply drag and drop your PDF file into the upload zone. We support large files up to 20MB. 
                    The system works best with invoices, bank statements, purchase orders, and inventory lists.
                  </p>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-brand-600 mb-2 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-sm font-bold">2</span>
                    AI Processing
                  </h4>
                  <p className="text-slate-600 pl-11">
                    Our advanced Gemini AI scans the document, intelligently detecting table structures even if they lack grid lines. 
                    It converts images and text into structured data.
                  </p>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-brand-600 mb-2 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-sm font-bold">3</span>
                    Export Results
                  </h4>
                  <p className="text-slate-600 pl-11">
                    Once analyzed, you can view the data in the dashboard, check visualization charts, and download the results.
                    Use the <strong>"Export All Excel"</strong> button to get a multi-sheet workbook containing all tables.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
                <h4 className="font-bold text-slate-800 mb-4 text-lg">Features & Capabilities</h4>
                <ul className="space-y-4">
                  {[
                    "Multi-table extraction from single PDF",
                    "Automatic data cleaning & formatting",
                    "Smart charts generation for numeric data",
                    "Multi-sheet Excel export (XML format)",
                    "Secure in-memory processing (Privacy focused)",
                    "Mobile responsive design",
                    "Totally Free to use"
                  ].map((feat, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle2 size={18} className="text-green-500 mt-0.5 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 pt-6 border-t border-slate-200">
                  <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                    <BrainCircuit size={18} className="text-purple-500" />
                    Pro Tip
                  </h4>
                  <p className="text-sm text-slate-500 italic">
                    "For best results with scanned documents, ensure the image is clear and not rotated. 
                    The AI can infer headers, but clear table borders help accuracy."
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsDashboard;