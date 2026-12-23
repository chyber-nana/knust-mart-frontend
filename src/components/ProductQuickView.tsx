import { Navigate } from "react-router-dom";
import { Card, Meta } from "../api";

export default function ProductQuickView({ product }: { product: Card; meta: Meta | null; onClose: () => void }) {
  return <Navigate to={`/products/${product.id}`} />;
}
