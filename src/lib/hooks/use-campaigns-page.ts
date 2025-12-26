
// src/lib/hooks/use-campaigns-page.ts
/**
 * @file use-campaigns-page.ts
 * @description Hook orquestador soberano. Compone hooks atómicos para gestionar
 *              el estado completo de la página de "Gestión de Campañas".
 * @author L.I.A. Legacy
 * @version 15.0.0
 * @see .docs-espejo/lib/hooks/use-campaigns-page.ts.md
 */
"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  createCampaignAction,
  deleteCampaignAction,
} from "@/lib/actions/campaigns.actions";
import { type CampaignMetadata } from "@/lib/data/campaigns";
import { useCampaignActions } from "@/lib/hooks/use-campaign-actions";
import { useCampaignFilters } from "@/lib/hooks/use-campaign-filters";
import { clientLogger } from "@/lib/logger";
import { isActionError } from "@/lib/validators";
import { useOptimisticResourceManagement } from "./use-optimistic-resource-management";

export interface UseCampaignsPageProps {
  initialCampaigns: CampaignMetadata[];
  initialSearchQuery: string;
  siteId: string;
  initialStatus: any;
  initialSortBy: any;
}

export function useCampaignsPage(props: UseCampaignsPageProps) {
  clientLogger.trace({}, "[useCampaignsPage] Hook orquestador inicializado.");
  const tErrors = useTranslations("shared.ValidationErrors");
  const router = useRouter();

  const { filters, setFilters, isSyncing } = useCampaignFilters({
    initialSearchQuery: props.initialSearchQuery,
    initialStatus: props.initialStatus,
    initialSortBy: props.initialSortBy,
  });

  const { isActionPending, ...actions } = useCampaignActions();

  const createOptimisticCampaign = (formData: FormData): CampaignMetadata => {
    const name = formData.get("name") as string;
    return {
      id: `optimistic-${Date.now()}`,
      name: name || "Nueva Campaña",
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      site_id: props.siteId,
      status: "draft",
      status_id: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      affiliate_url: null,
      creation_id: `optimistic-creation-${Date.now()}`,
    };
  };

  const {
    items: campaigns,
    isPending: isOptimisticPending,
    mutatingId,
    handleCreate,
    handleDelete,
  } = useOptimisticResourceManagement<CampaignMetadata>({
    initialItems: props.initialCampaigns,
    createAction: createCampaignAction,
    deleteAction: deleteCampaignAction,
    createOptimisticItem: createOptimisticCampaign,
  });

  const handleCreateCampaign = async (formData: FormData) => {
    if (!handleCreate) return;
    const result = await handleCreate(formData);
    if (result.success) {
      toast.success(tErrors("campaigns.create_success"));
      router.refresh();
    } else if (isActionError(result)) {
      toast.error(tErrors(result.error, { defaultValue: result.error }));
    }
  };

  return {
    campaigns,
    isPending: isOptimisticPending || isActionPending,
    isSyncing,
    mutatingId,
    searchTerm: filters.q,
    setSearchTerm: (value: string) => setFilters((f) => ({ ...f, q: value })),
    statusFilter: filters.status,
    setStatusFilter: (status: any) => setFilters((f) => ({ ...f, status })),
    sortBy: filters.sort,
    setSortBy: (sort: any) => setFilters((f) => ({ ...f, sort })),
    handleCreateCampaign,
    handleDelete,
    ...actions,
  };
}
// src/lib/hooks/use-campaigns-page.ts