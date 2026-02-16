import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useJobs(criteriaId?: number) {
  return useQuery({
    queryKey: [api.jobs.list.path, criteriaId],
    queryFn: async () => {
      const url = new URL(api.jobs.list.path, window.location.origin);
      if (criteriaId) {
        url.searchParams.append("criteriaId", criteriaId.toString());
      }
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch jobs");
      return api.jobs.list.responses[200].parse(await res.json());
    },
  });
}

export function useTriggerSearch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.jobs.triggerSearch.path, {
        method: api.jobs.triggerSearch.method,
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to trigger search");
      return api.jobs.triggerSearch.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.jobs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.notifications.list.path] }); // New jobs might create notifications
      
      toast({
        title: "Search Complete",
        description: data.message,
      });
    },
    onError: () => {
      toast({
        title: "Search Failed",
        description: "Could not trigger job search. Please try again.",
        variant: "destructive",
      });
    },
  });
}
