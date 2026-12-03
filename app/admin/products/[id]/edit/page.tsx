import AdminGuard from "../../../../../components/AdminGuard";
import ProductForm from "../../../../../components/ProductForm";

export const instant = false;

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AdminGuard>
      <ProductForm productId={id} />
    </AdminGuard>
  );
}
