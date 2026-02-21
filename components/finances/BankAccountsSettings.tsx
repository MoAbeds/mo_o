"use client";

import { useState } from "react";
import {
  useBankAccounts,
  useCreateBankAccount,
  useDeleteBankAccount,
  useImportBankCSV,
} from "@/lib/hooks/useBankSync";
import { Loader2, Plus, Building2, UploadCloud, Trash2, X } from "lucide-react";

export function BankAccountsSettings() {
  const { data: accounts = [], isLoading } = useBankAccounts();
  const { mutate: createAccount, isPending: creating } = useCreateBankAccount();
  const { mutate: deleteAccount } = useDeleteBankAccount();
  const { mutate: importCSV, isPending: importing } = useImportBankCSV();

  const [isAdding, setIsAdding] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");
  const [newInstitution, setNewInstitution] = useState("");

  // For local CSV import
  const [selectedAccountForImport, setSelectedAccountForImport] = useState<
    string | null
  >(null);

  const handleCreate = () => {
    if (!newAccountName.trim() || !newInstitution.trim()) return;
    createAccount({
      name: newAccountName,
      institution_name: newInstitution,
      account_type: "checking", // default for manual
      currency: "USD",
    });
    setIsAdding(false);
    setNewAccountName("");
    setNewInstitution("");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedAccountForImport || !e.target.files?.[0]) return;

    importCSV({
      file: e.target.files[0],
      accountId: selectedAccountForImport,
    });

    // Reset file input
    e.target.value = "";
    setSelectedAccountForImport(null);
  };

  if (isLoading)
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );

  return (
    <div className="p-6 max-w-2xl text-sm">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-white">Bank Accounts</h2>
        <button
          onClick={() => setIsAdding(true)}
          className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-sm font-medium flex items-center transition-colors"
        >
          <Plus className="w-4 h-4 mr-1" /> Add Account
        </button>
      </div>

      {isAdding && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6 space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold">Add Manual Account</h3>
            <button
              onClick={() => setIsAdding(false)}
              className="text-gray-400 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">
                Account Name
              </label>
              <input
                value={newAccountName}
                onChange={(e: any) => setNewAccountName(e.target.value)}
                placeholder="e.g. Operating Checking"
                className="bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm w-full outline-none text-white focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">
                Institution Name
              </label>
              <input
                value={newInstitution}
                onChange={(e: any) => setNewInstitution(e.target.value)}
                placeholder="e.g. Chase Bank"
                className="bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm w-full outline-none text-white focus:border-indigo-500"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleCreate}
              disabled={creating}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors disabled:opacity-50"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}{" "}
              Save Account
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {accounts.length === 0 ? (
          <div className="text-center py-12 border border-white/5 border-dashed rounded-2xl text-gray-500">
            No bank accounts linked yet. Add one to import transactions.
          </div>
        ) : (
          accounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center justify-between group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                  <Building2 size={20} />
                </div>
                <div>
                  <div className="font-semibold text-gray-200">{acc.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {acc.institution_name}{" "}
                    {acc.mask ? `(**** ${acc.mask})` : ""}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Upload CSV Button */}
                <div className="relative">
                  <input
                    type="file"
                    accept=".csv"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
                    disabled={importing}
                    onChange={handleFileUpload}
                    onClick={() => setSelectedAccountForImport(acc.id)}
                  />
                  <button className="bg-transparent border border-white/10 text-gray-300 hover:bg-white/5 hover:text-white pointer-events-none px-3 py-1.5 rounded-lg text-sm font-medium flex items-center transition-colors">
                    {importing && selectedAccountForImport === acc.id ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <UploadCloud className="w-4 h-4 mr-2" />
                    )}
                    Import CSV
                  </button>
                </div>

                <button
                  onClick={() => deleteAccount(acc.id)}
                  className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-8 pt-6 border-t border-white/10 text-xs text-gray-500">
        <p>
          Note: Import a CSV export from your bank to automatically parse and
          categorize transactions using Apex AI. Ensure your CSV contains
          amounts, dates, and descriptions.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            className="border border-white/10 bg-transparent text-gray-400 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center opacity-50 cursor-not-allowed"
            disabled
          >
            Plaid Integration (Coming Soon)
          </button>
        </div>
      </div>
    </div>
  );
}
