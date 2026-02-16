import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { InsertCriteria, Criteria } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useCriteria() {
  const { toast } = useToast();
  return useQuery({
    queryKey: [api.criteria.list.path],
    queryFn: async () => {
      const res = await fetch(api.criteria.list.path, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) return null; // Handled by useAuth generally, but good to be safe
        throw new Error("Failed to fetch search criteria");
      }
      return api.criteria.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateCriteria() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertCriteria) => {
      const validated = api.criteria.create.input.parse(data);
      const res = await fetch(api.criteria.create.path, {
        method: api.criteria.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.criteria.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create criteria");
      }
      return api.criteria.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.criteria.list.path] });
      toast({
        title: "Criteria Created",
        description: "We'll start looking for matching jobs shortly.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteCriteria() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.criteria.delete.path, { id });
      const res = await fetch(url, {
        method: api.criteria.delete.method,
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to delete criteria");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.criteria.list.path] });
      toast({
        title: "Criteria Deleted",
        description: "We will no longer search for these jobs.",
      });
    },
  });
}
