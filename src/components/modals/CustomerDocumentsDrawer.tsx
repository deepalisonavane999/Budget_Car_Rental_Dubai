import React from 'react';
import {
  X,
  FileText,
  CheckCircle2,
  Download,
  Calendar,
  Globe,
  ImageIcon,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export const CustomerDocumentsDrawer: React.FC = () => {
  const { customer, isDocDrawerOpen, setIsDocDrawerOpen } = useWorkspace();

  if (!isDocDrawerOpen) return null;

  const docs = Array.isArray(customer.identityDocuments) ? customer.identityDocuments : [];

  const getDocTitle = (doc: any, idx: number): string => {
    return (
      doc.identityDocumentTypeName ||
      doc.documentType ||
      doc.description ||
      doc.name ||
      `Document #${idx + 1}`
    );
  };

  const getValidImages = (doc: any) => {
    const list: Array<{ id?: number; name?: string; url: string }> = [];
    if (Array.isArray(doc.images)) {
      doc.images.forEach((img: any) => {
        const u = img?.url || img?.imageURL || img?.path;
        if (u && typeof u === 'string' && u.trim().length > 0) {
          list.push({
            id: img.id,
            name: img.name || img.description || 'document',
            url: u.trim(),
          });
        }
      });
    }
    // Fallback if doc itself has url
    if (list.length === 0 && (doc.url || doc.imageURL)) {
      const u = doc.url || doc.imageURL;
      if (typeof u === 'string' && u.trim().length > 0) {
        list.push({
          id: doc.id,
          name: doc.name || 'document',
          url: u.trim(),
        });
      }
    }
    return list;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-2xs select-none animate-fade-in">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col justify-between overflow-hidden border-l border-slate-200">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Identity Documents</h3>
              <p className="text-[10px] text-slate-500">
                Customer: <span className="font-mono font-semibold">{customer.name} ({customer.id})</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsDocDrawerOpen(false)}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list strictly from API response */}
        <div className="p-4 flex-1 overflow-y-auto space-y-3 text-xs select-text">
          {docs.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-xs text-slate-500">No identity documents on record</p>
            </div>
          ) : (
            <div className="space-y-3">
              {docs.map((doc: any, idx: number) => {
                const title = getDocTitle(doc, idx);
                const validImages = getValidImages(doc);
                const issueDate = doc.issueDate ? String(doc.issueDate).split('T')[0] : null;
                const expiryDate = doc.expiryDate ? String(doc.expiryDate).split('T')[0] : null;

                return (
                  <div
                    key={doc.id ?? idx}
                    className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs hover:border-blue-200 transition-colors space-y-2"
                  >
                    {/* Document Title & Status */}
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                        <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">{title}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 flex items-center space-x-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Available</span>
                      </span>
                    </div>

                    {/* Document Details Grid */}
                    <div className="bg-slate-50/80 rounded-lg p-2 grid grid-cols-2 gap-1.5 text-[11px] border border-slate-100">
                      {(doc.documentNo || doc.number) && (
                        <div className="col-span-2">
                          <span className="text-[10px] text-slate-400 block">Document No</span>
                          <span className="font-mono font-bold text-slate-800">
                            {doc.documentNo || doc.number}
                          </span>
                        </div>
                      )}

                      {doc.issuedBy && (
                        <div>
                          <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                            <Globe className="w-2.5 h-2.5" />
                            <span>Issued By</span>
                          </span>
                          <span className="font-semibold text-slate-700">{doc.issuedBy}</span>
                        </div>
                      )}

                      {issueDate && (
                        <div>
                          <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                            <Calendar className="w-2.5 h-2.5" />
                            <span>Issue Date</span>
                          </span>
                          <span className="font-mono text-slate-700">{issueDate}</span>
                        </div>
                      )}

                      {expiryDate && (
                        <div>
                          <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                            <Calendar className="w-2.5 h-2.5" />
                            <span>Expiry Date</span>
                          </span>
                          <span className="font-mono font-semibold text-slate-800">{expiryDate}</span>
                        </div>
                      )}
                    </div>

                    {/* Attachments & Direct Download Button */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      {validImages.length > 0 ? (
                        <>
                          <div className="flex items-center space-x-1 text-[10px] text-slate-500 truncate mr-2">
                            <ImageIcon className="w-3 h-3 text-blue-600 shrink-0" />
                            <span className="truncate font-mono">
                              {validImages.length === 1 && validImages[0].name
                                ? validImages[0].name
                                : `${validImages.length} attached`}
                            </span>
                          </div>

                          <div className="flex items-center space-x-1.5 shrink-0">
                            {validImages.map((img, imgIdx) => (
                              <a
                                key={img.id ?? imgIdx}
                                href={img.url}
                                download={img.name || 'document'}
                                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition-colors cursor-pointer shadow-2xs"
                                title={img.name || 'Download document'}
                              >
                                <Download className="w-3 h-3" />
                                <span>Download{validImages.length > 1 ? ` #${imgIdx + 1}` : ''}</span>
                              </a>
                            ))}
                          </div>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No image file attached</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end text-[11px] shrink-0">
          <button
            onClick={() => setIsDocDrawerOpen(false)}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
