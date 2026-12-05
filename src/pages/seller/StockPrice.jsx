import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProduct, updateStockPrice } from "../../api/product";
import LoadingSpinner from "../../components/LoadingSpinner";

function StockPriceForm({ product }) {
  const queryClient = useQueryClient();
  const [variants, setVariants] = useState(() =>
    (product.variants || []).map((variant) => ({
      variantId: variant._id,
      combination: variant.combination || [],
      sku: variant.sku || "",
      price: String(variant.price ?? ""),
      stock: String(variant.stock ?? 0),
    }))
  );

  const updateMutation = useMutation({
    mutationFn: () =>
      updateStockPrice(
        product._id,
        variants.map(({ variantId, price, stock }) => ({
          variantId,
          price: Number(price),
          stock: Number(stock),
        }))
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller-product", product._id] });
    },
  });

  const errorMessage =
    updateMutation.error?.response?.data?.message || updateMutation.error?.message;
  const hasInvalidValues = variants.some(
    (variant) =>
      !Number.isFinite(Number(variant.price)) ||
      Number(variant.price) <= 0 ||
      !Number.isInteger(Number(variant.stock)) ||
      Number(variant.stock) < 0
  );

  return (
    <div className="prod-page">
      <div className="prod-header">
        <div>
          <h1>Stock and prices</h1>
          <p className="prod-meta">{product.name}</p>
        </div>
        <Link className="btn" to={`/seller/products/${product._id}`}>
          Back to product
        </Link>
      </div>

      {updateMutation.isSuccess && (
        <p className="msg-ok" role="status">
          Stock and prices updated.
        </p>
      )}
      {updateMutation.isError && (
        <p className="alert-error" role="alert">
          {errorMessage || "Could not update stock and prices."}
        </p>
      )}

      {variants.length === 0 ? (
        <div className="prod-card">
          <p className="prod-meta">This product has no saved variants yet.</p>
          <Link className="btn btn-primary" to={`/seller/products/${product._id}?step=1`}>
            Configure variations
          </Link>
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="prod-table">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant, index) => (
                  <tr key={variant.variantId}>
                    <td>
                      {variant.combination
                        .map((item) => `${item.attribute?.name || "Option"}: ${item.value}`)
                        .join(" / ")}
                    </td>
                    <td>{variant.sku || "—"}</td>
                    <td>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={variant.price}
                        onChange={(event) =>
                          setVariants((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, price: event.target.value }
                                : item
                            )
                          )
                        }
                        aria-label={`Price for variant ${index + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={variant.stock}
                        onChange={(event) =>
                          setVariants((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, stock: event.target.value }
                                : item
                            )
                          )
                        }
                        aria-label={`Stock for variant ${index + 1}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={updateMutation.isPending || hasInvalidValues}
            onClick={() => updateMutation.mutate()}
          >
            {updateMutation.isPending ? "Saving…" : "Save stock and prices"}
          </button>
        </>
      )}
    </div>
  );
}

export default function StockPrice() {
  const { id } = useParams();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["seller-product", id],
    queryFn: () => getProduct(id),
  });

  if (isLoading) {
    return (
      <div className="prod-page">
        <LoadingSpinner label="Loading product" />
      </div>
    );
  }
  if (isError || !data?.data) {
    return (
      <div className="prod-page">
        <p className="alert-error" role="alert">
          {error?.response?.data?.message || "Product could not be loaded."}
        </p>
      </div>
    );
  }

  return <StockPriceForm key={data.data._id} product={data.data} />;
}
