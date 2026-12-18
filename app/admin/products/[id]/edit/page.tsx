import ProductEditor from "../../../../../components/admin/ProductEditor";
import { requireAdmin } from "../../../../../lib/adminAuth";

export const instant = false;

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <ProductEditor productId={Number(id)} />;
}
