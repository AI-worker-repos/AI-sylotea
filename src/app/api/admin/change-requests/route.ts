import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  listCatalogChangeRequests,
  countPendingChangeRequests,
} from "@/shared/db/queries";
import {
  requireSuperAdmin,
  isSuperAdmin,
} from "@/modules/admin/auth";
import {
  CHANGE_REQUEST_ENTITIES,
  CHANGE_REQUEST_STATUSES,
} from "@/shared/db/schema";

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = request.nextUrl;
  const entityParam = searchParams.get("entity");
  const statusParam = searchParams.get("status") ?? "pending";
  const mine = searchParams.get("mine") === "1";

  const entityParse = entityParam
    ? z.enum(CHANGE_REQUEST_ENTITIES).safeParse(entityParam)
    : null;
  if (entityParam && !entityParse?.success) {
    return NextResponse.json({ error: "Invalid entity." }, { status: 400 });
  }

  const statusParse = z.enum(CHANGE_REQUEST_STATUSES).safeParse(statusParam);
  if (!statusParse.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const requestedBy =
    mine || !isSuperAdmin(auth.admin)
      ? auth.admin.kind === "user"
        ? auth.admin.id
        : undefined
      : undefined;

  try {
    const [requests, counts] = await Promise.all([
      listCatalogChangeRequests({
        entity: entityParse?.success ? entityParse.data : undefined,
        status: statusParse.data,
        requestedBy,
        limit: 100,
      }),
      isSuperAdmin(auth.admin)
        ? countPendingChangeRequests()
        : Promise.resolve({ product: 0, category: 0, stock: 0, total: 0 }),
    ]);

    // Normalize for JSON clients: Dates → ISO, payload always a string.
    const safeRequests = requests.map((r) => ({
      ...r,
      created_at:
        r.created_at instanceof Date
          ? r.created_at.toISOString()
          : r.created_at,
      reviewed_at:
        r.reviewed_at instanceof Date
          ? r.reviewed_at.toISOString()
          : r.reviewed_at,
      payload:
        typeof r.payload === "string"
          ? r.payload
          : JSON.stringify(r.payload ?? {}),
    }));

    return NextResponse.json({ requests: safeRequests, counts });
  } catch (err) {
    console.error("[admin/change-requests GET]", err);
    return NextResponse.json({ error: "Failed to load requests." }, { status: 500 });
  }
}
