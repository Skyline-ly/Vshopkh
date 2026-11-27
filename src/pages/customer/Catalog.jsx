import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api/axios";
import {
  getPublicProductTypeFilters,
  getPublicProducts,
} from "../../api/product";
import "../../styles/product.css";

const DEFAULT_SORT = "-createdAt";
const EMPTY = { brand: "", sort: DEFAULT_SORT, minPrice: "", maxPrice: "", attrs: {} };

const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

const formatPrice = (item) => {
  if (item.minPrice == null) return "Price unavailable";
  if (item.minPrice === item.maxPrice) return money(item.minPrice);
  return `From ${money(item.minPrice)}`;
};

export default function Catalog() {
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const productType = searchParams.get("productType") || "";

  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState(EMPTY);     // edited inside the modal
  const [applied, setApplied] = useState(EMPTY); // sent to the API
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    setPage(1);
    setDraft(EMPTY);
    setApplied(EMPTY);
    setFilterOpen(Boolean(category || productType));
  }, [search, category, productType]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const brandsQuery = useQuery({
    queryKey: ["public-brands", productType],
    queryFn: () =>
      api
        .get("/brand/public", { params: productType ? { productType } : {} })
        .then((r) => r.data.data || []),
  });

  const filtersQuery = useQuery({
    queryKey: ["public-product-type-filters", productType],
    queryFn: () => getPublicProductTypeFilters(productType),
    enabled: Boolean(productType),
  });

  const selectedAttributes = Object.fromEntries(
    Object.entries(applied.attrs).filter(([, v]) => v)
  );

  const params = { page, limit: 12, sort: applied.sort };
  if (search.trim()) params.search = search.trim();
  if (category) params.category = category;
  if (productType) params.productType = productType;
  if (applied.brand) params.brand = applied.brand;
  if (Object.keys(selectedAttributes).length)
    params.attributes = JSON.stringify(selectedAttributes);
  if (applied.minPrice) params.minPrice = applied.minPrice;
  if (applied.maxPrice) params.maxPrice = applied.maxPrice;

  const productsQuery = useQuery({
    queryKey: ["catalog-products", params],
    queryFn: () => getPublicProducts(params),
    placeholderData: keepPreviousData,
  });

  const brands = brandsQuery.data || [];
  const availableFilters = filtersQuery.data?.data?.attributes || [];
  const products = productsQuery.data?.data || [];
  const pagination = productsQuery.data?.pagination;
  const resultCount = pagination?.total ?? products.length;

  const appliedCount =
    Object.keys(selectedAttributes).length +
    (applied.brand ? 1 : 0) +
    (applied.minPrice || applied.maxPrice ? 1 : 0);

  const applyFilters = () => {
    setApplied(draft);
    setPage(1);
    setFilterOpen(false);
  };

  const clearFilters = () => {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setPage(1);
  };

  const openFilters = () => {
    setDraft(applied);
    setFilterOpen(true);
  };

  return (
    <div className="prod-page catalog-page">
      {filterOpen && (
        <div className="filter-modal-backdrop" onClick={() => setFilterOpen(false)}>
          <div
            className="filter-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Product filters"
          >
            <div className="filter-modal-header">
              <h2>Refine results</h2>
              <button
                type="button"
                className="filter-modal-close"
                onClick={() => setFilterOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="filter-modal-body">
              <label>
                <span>Brand</span>
                <select
                  value={draft.brand}
                  onChange={(e) => setDraft((d) => ({ ...d, brand: e.target.value }))}
                >
                  <option value="">All brands</option>
                  {brands.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </label>

              <label>
                <span>Sort</span>
                <select
                  value={draft.sort}
                  onChange={(e) => setDraft((d) => ({ ...d, sort: e.target.value }))}
                >
                  <option value="-createdAt">Newest</option>
                  <option value="createdAt">Oldest</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="-name">Name (Z–A)</option>
                  <option value="minPrice">Price ↑</option>
                  <option value="-minPrice">Price ↓</option>
                </select>
              </label>

              <label>
                <span>Min price</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={draft.minPrice}
                  onChange={(e) => setDraft((d) => ({ ...d, minPrice: e.target.value }))}
                />
              </label>

              <label>
                <span>Max price</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={draft.maxPrice}
                  onChange={(e) => setDraft((d) => ({ ...d, maxPrice: e.target.value }))}
                />
              </label>

              {productType && availableFilters.length > 0 && (
                <div className="filter-modal-attrs">
                  {availableFilters.map(({ attribute, values }) => (
                    <label key={attribute._id}>
                      <span>{attribute.name}</span>
                      <select
                        value={draft.attrs[attribute._id] || ""}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            attrs: { ...d.attrs, [attribute._id]: e.target.value },
                          }))
                        }
                      >
                        <option value="">All</option>
                        {values.map((val) => (
                          <option key={val} value={val}>{val}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="filter-modal-footer">
              <button type="button" className="btn btn-ghost" onClick={() => { clearFilters(); setFilterOpen(false); }}>
                Clear
              </button>
              <button type="button" className="btn btn-primary" onClick={applyFilters}>
                Apply filters
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="catalog-results-bar">
        <p>
          {productsQuery.isLoading
            ? "Looking for products…"
            : `${resultCount} product${resultCount === 1 ? "" : "s"}`}
        </p>
        <button type="button" className="btn" onClick={openFilters}>
          Filters{appliedCount > 0 && ` (${appliedCount})`}
        </button>
      </div>

      {productsQuery.isLoading ? (
        <div className="catalog-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="catalog-card catalog-skeleton" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="prod-empty catalog-empty">
          <h3>Nothing here yet</h3>
          <p className="prod-meta">Try another category or clear filters.</p>
          {appliedCount > 0 && (
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className={`catalog-grid ${productsQuery.isPlaceholderData ? "is-fetching" : ""}`}>
          {products.map((item) => (
            <Link key={item._id} to={`/products/${item._id}`} className="catalog-card">
              <div className="catalog-card-media">
                {item.image?.url ? (
                  <img src={item.image.url} alt={item.name} loading="lazy" />
                ) : (
                  <div className="catalog-card-placeholder">No image</div>
                )}
                {item.isSoldOut && <span className="catalog-sold-out">Sold out</span>}
              </div>
              <div className="catalog-card-body">
                <span className="catalog-brand">
                  {item.brandName || item.brand?.name || "\u00A0"}
                </span>
                <h3>{item.name}</h3>
                <p className="catalog-price">{formatPrice(item)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="catalog-pagination">
          <button type="button" className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            ← Previous
          </button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <button
            type="button"
            className="btn"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}