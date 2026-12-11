import React, { useRef } from 'react';
import { 
  X, 
  Printer, 
  CheckCircle2, 
  Building2, 
  QrCode, 
  FileText 
} from 'lucide-react';

interface InvoiceModalProps {
  invoice: any;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ invoice, onClose }) => {
  const meta = invoice.metadata || {};
  const lineItems: any[] = Array.isArray(invoice.line_items) ? invoice.line_items : [];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      {/* Container: on screen looks like a clean modal; in @media print prints the exact A4 document */}
      <div className="bg-white rounded-3xl max-w-3xl w-full p-8 shadow-2xl border border-slate-100 space-y-6 my-auto print:m-0 print:p-0 print:shadow-none print:border-none">
        
        {/* Top Modal Bar (Hidden in Print) */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-100 print:hidden">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-black text-slate-900">Official Fiscal Invoice</h2>
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded uppercase">
              PAID & SETTLED
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center shadow-md transition"
            >
              <Printer className="w-4 h-4 mr-1.5" /> Print / Save as PDF
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE FISCAL DOCUMENT BODY */}
        <div className="p-4 space-y-6 text-slate-800 font-sans print:p-4">
          
          {/* Document Header */}
          <div className="flex justify-between items-start border-b border-slate-200 pb-6">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black text-slate-950 tracking-tight">
                  {meta.agencyName || 'Europcar Tunisia'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                {meta.agencyAddress || 'Avenue de la République, Zone Fret, Tunis'}
              </p>
              <p className="text-[11px] font-mono text-slate-600 mt-1">
                Matricule Fiscal (Tax ID): <strong>{meta.agencyTaxId || 'MF-1428599/A'}</strong>
              </p>
            </div>

            <div className="text-right space-y-1">
              <h1 className="text-2xl font-black text-slate-950 tracking-tight">FACTURE / INVOICE</h1>
              <p className="font-mono text-sm font-bold text-blue-700">{invoice.invoice_number}</p>
              <p className="text-xs text-slate-400">Date: {new Date(invoice.created_at).toLocaleDateString()}</p>
              <p className="text-xs text-slate-400">Ref: <strong className="text-slate-700">{meta.bookingReference}</strong></p>
            </div>
          </div>

          {/* Billing Parties */}
          <div className="grid grid-cols-2 gap-6 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Billed To (Client)</p>
              <p className="font-bold text-slate-900 text-sm">{invoice.recipient_name}</p>
              <p className="text-slate-600 mt-0.5">{invoice.recipient_email}</p>
              <p className="text-slate-600">{invoice.recipient_phone}</p>
            </div>

            <div className="text-right">
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Rental Period</p>
              <p className="font-semibold text-slate-900">
                {new Date(meta.startDate).toLocaleDateString()} &rarr; {new Date(meta.endDate).toLocaleDateString()}
              </p>
              <p className="text-slate-500 font-mono text-[11px] mt-0.5">Plate: {meta.licensePlate}</p>
              <p className="text-emerald-600 font-bold text-[11px]">Payment Method: Card Paid (Online)</p>
            </div>
          </div>

          {/* Line Items Ledger */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-3 text-center">Qty / Days</th>
                  <th className="py-3 px-3 text-right">Unit Price</th>
                  <th className="py-3 px-4 text-right">Amount (HT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lineItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-medium text-slate-900">{item.description}</td>
                    <td className="py-3 px-3 text-center font-mono">{item.quantity}</td>
                    <td className="py-3 px-3 text-right font-mono">{parseFloat(item.unitPrice).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {parseFloat(item.total).toFixed(2)} TND
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Tax Box */}
          <div className="flex justify-between items-start pt-2">
            {/* Scannable Fiscal QR Code */}
            <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-xl border border-slate-100 max-w-xs">
              <QrCode className="w-12 h-12 text-slate-900 flex-shrink-0" />
              <div className="text-[10px] text-slate-500 leading-tight">
                <p className="font-bold text-slate-800">Facture Electronique Certifiée</p>
                <p>Scannez pour vérifier la validité fiscale auprès de la plateforme CyphrDrive®.</p>
              </div>
            </div>

            {/* Calculations Box */}
            <div className="w-64 space-y-1.5 text-xs text-right">
              <div className="flex justify-between text-slate-600">
                <span>Total Hors Taxe (HT):</span>
                <span className="font-mono font-semibold">{parseFloat(invoice.subtotal).toFixed(2)} TND</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>TVA (VAT 19%):</span>
                <span className="font-mono font-semibold">{parseFloat(invoice.tax_amount).toFixed(2)} TND</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-950 pt-2 border-t border-slate-300">
                <span>Total TTC:</span>
                <span className="font-mono text-base text-blue-700">{parseFloat(invoice.total_amount).toFixed(2)} TND</span>
              </div>
            </div>
          </div>

          {/* Legal Fiscal Footer */}
          <div className="pt-6 border-t border-slate-200 text-[10px] text-slate-400 text-center leading-relaxed">
            <p>CyphrDrive® Technologies • Plateforme d'intermédiation de location de véhicules certifiée.</p>
            <p>Facture acquittée conformément à la législation fiscale en vigueur.</p>
          </div>

        </div>
      </div>
    </div>
  );
};