import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// Types
export interface BankAccount {
  id: string;
  name: string;
  institution_name?: string;
  account_type?: string;
  mask?: string;
  current_balance?: number;
  currency?: string;
}

export interface BankTransaction {
  id: string;
  account_id: string;
  date: string;
  amount: number;
  name: string;
  merchant_name?: string;
  currency?: string;
  pending: boolean;
  ai_suggested_category?: string;
  status: "pending_review" | "approved" | "ignored";
  linked_expense_id?: string;
  linked_income_id?: string;
  bank_accounts?: { name: string; institution_name: string };
}

// Hooks
export function useBankAccounts() {
  return useQuery({
    queryKey: ["bankAccounts"],
    queryFn: async () => {
      const res = await fetch("/api/finances/bank-accounts");
      if (!res.ok) throw new Error("Failed to fetch bank accounts");
      return res.json() as Promise<BankAccount[]>;
    },
  });
}

export function useCreateBankAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (account: Partial<BankAccount>) => {
      const res = await fetch("/api/finances/bank-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(account),
      });
      if (!res.ok) throw new Error("Failed to create bank account");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bankAccounts"] });
    },
  });
}

export function useDeleteBankAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/finances/bank-accounts/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete account");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bankAccounts"] });
    },
  });
}

export function useBankTransactions(
  status: string = "pending_review",
  accountId?: string,
) {
  return useQuery({
    queryKey: ["bankTransactions", status, accountId],
    queryFn: async () => {
      let url = `/api/finances/transactions?status=${status}`;
      if (accountId) url += `&account_id=${accountId}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json() as Promise<BankTransaction[]>;
    },
  });
}

export function useUpdateBankTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<BankTransaction>;
    }) => {
      const res = await fetch(`/api/finances/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update transaction");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bankTransactions"] });
      // Invalidate expenses/income in case we approved a transaction and handled it locally
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["income"] });
    },
  });
}

export function useImportBankCSV() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      file,
      accountId,
    }: {
      file: File;
      accountId: string;
    }) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("account_id", accountId);

      const res = await fetch("/api/finances/transactions/import", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to import CSV");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bankTransactions"] });
      alert("Transactions imported successfully. Our AI is categorizing them!");
    },
    onError: (err) => {
      alert(err.message);
    },
  });
}
