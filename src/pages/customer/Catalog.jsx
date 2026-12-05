import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { LoaderCircle, SlidersHorizontal } from "lucide-react";
import api from "../../api/axios";
import ProductCard from "../../components/ProductCard";
import {
  getPublicProductTypeFilters,
  getPublicProducts,
} from "../../api/product";
import { getPublicSellerProfile } from "../../api/user";
import "../../styles/product.css";

const DEFAULT_SORT = "-createdAt";

export default function Catalog() {
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const productType = searchParams.get("productType") || "";
  const sellerId = searchParams.get("sellerId") || "";
  const newArrivalsOnly = searchParams.get("newArrivalsOnly") === "true";

  return (
    <CatalogContent
      key={JSON.stringify([search, category, productType, sellerId, newArrivalsOnly])}
      search={search}
      category={category}
      productType={productType}
      sellerId={sellerId}
      newArrivalsOnly={newArrivalsOnly}
    />
  );
}

function CatalogContent({
  search,
  category,
  productType,
  sellerId,
  newArrivalsOnly,
}) {
  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [filterValues, setFilterValues] = useState({});
  const [appliedFilters, setAppliedFilters] = useState({});
  const [priceRange, setPriceRange] = useState({ minPrice: "", maxPrice: "" });
  const [appliedPriceRange, setAppliedPriceRange] = useState({
    minPrice: "",
    maxPrice: "",
  });

  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    if (!filterOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setFilterOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [filterOpen]);

  const brandsQuery = useQuery({
    queryKey: ["public-brands", productType],
    queryFn: () =>
      api
        .get("/brand/public", {
          params: productType ? { productType } : {},
        })
        .then((r) => r.data.data || []),
  });

  const filtersQuery = useQuery({
    queryKey: ["public-product-type-filters", productType],
    queryFn: () => getPublicProductTypeFilters(productType),
    enabled: Boolean(productType),
  });

  const selectedAttributes = Object.fromEntries(
    Object.entries(appliedFilters).filter(([, value]) => value)
  );

  const params = { page, limit: 12, sort };
  if (search.trim()) params.search = search.trim();
  if (category) params.category = category;
  if (productType) params.productType = productType;
  if (newArrivalsOnly) params.newArrivalsOnly = true;
  if (brand) params.brand = brand;
  if (Object.keys(selectedAttributes).length) {
    params.attributes = JSON.stringify(selectedAttributes);
  }
  if (appliedPriceRange.minPrice) params.minPrice = appliedPriceRange.minPrice;
  if (appliedPriceRange.maxPrice) params.maxPrice = appliedPriceRange.maxPrice;
  if (sellerId) params.sellerId = sellerId;

  const productsQuery = useQuery({
    queryKey: ["catalog-products", params],
    queryFn: () => getPublicProducts(params),
  });

  const sellerQuery = useQuery({
    queryKey: ["public-seller", sellerId],
    queryFn: () => getPublicSellerProfile(sellerId),
    enabled: Boolean(sellerId),
  });

  const brands = brandsQuery.data || [];
  const availableFilters = filtersQuery.data?.data?.attributes || [];
  const products = productsQuery.data?.data || [];
  const pagination = productsQuery.data?.pagination;
  const seller = sellerQuery.data?.data;

  const applyFilters = () => {
    setAppliedFilters(
      Object.fromEntries(
        Object.entries(filterValues).filter(([, value]) => value)
      )
    );
    setAppliedPriceRange(priceRange);
    setPage(1);
    setFilterOpen(false);
  };

  const clearExtraFilters = () => {
    setBrand("");
    setSort(DEFAULT_SORT);
    setPage(1);
    setFilterValues({});
    setAppliedFilters({});
    setPriceRange({ minPrice: "", maxPrice: "" });
    setAppliedPriceRange({ minPrice: "", maxPrice: "" });
  };

  return (
    <div className="prod-page catalog-page">
      {filterOpen && (
        <div
          className="filter-modal-backdrop"
          onClick={() => setFilterOpen(false)}
        >
          <div
            className="filter-modal"
            id="catalog-filter-drawer"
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
              <div className="filter-field">
                <label htmlFor="filter-brand">Brand</label>
                <select
                  id="filter-brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                >
                  <option value="">All brands</option>
                  {brands.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-field">
                <label htmlFor="filter-sort">Sort</label>
                <select
                  id="filter-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="-createdAt">Newest</option>
                  <option value="createdAt">Oldest</option>
                  <option value="minPrice">Price ↑</option>
                  <option value="-minPrice">Price ↓</option>
                </select>
              </div>

              <div className="filter-field">
                <label htmlFor="filter-min-price">Min price</label>
                <input
                  id="filter-min-price"
                  type="number"
                  min="0"
                  value={priceRange.minPrice}
                  onChange={(e) =>
                    setPriceRange((p) => ({ ...p, minPrice: e.target.value }))
                  }
                  placeholder="0"
                />
              </div>

              <div className="filter-field">
                <label htmlFor="filter-max-price">Max price</label>
                <input
                  id="filter-max-price"
                  type="number"
                  min="0"
                  value={priceRange.maxPrice}
                  onChange={(e) =>
                    setPriceRange((p) => ({ ...p, maxPrice: e.target.value }))
                  }
                  placeholder="Any"
                />
              </div>

              {productType && availableFilters.length > 0 && (
                <div className="filter-modal-attrs">
                  {availableFilters.map(({ attribute, values }) => (
                    <div key={attribute._id} className="filter-field">
                      <label htmlFor={`filter-attr-${attribute._id}`}>
                        {attribute.name}
                      </label>
                      <select
                        id={`filter-attr-${attribute._id}`}
                        value={filterValues[attribute._id] || ""}
                        onChange={(e) =>
                          setFilterValues((c) => ({
                            ...c,
                            [attribute._id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">All</option>
                        {values.map((val) => (
                          <option key={val} value={val}>
                            {val}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="filter-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={clearExtraFilters}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={applyFilters}
              >
                Apply filters
              </button>
            </div>
          </div>
        </div>
      )}

      {sellerId && (
        <section className="catalog-shop-header">
          {sellerQuery.isLoading ? (
            <p>Loading shop…</p>
          ) : sellerQuery.isError ? (
            <p className="pd-seller-dialog-error" role="alert">
              {sellerQuery.error?.response?.data?.message ||
                "Could not load this shop."}
            </p>
          ) : seller ? (
            <>
              <div className="catalog-shop-header__identity">
                <div className="catalog-shop-header__avatar">
                  {seller.avatarUrl ? (
                    <img src={seller.avatarUrl} alt="" />
                  ) : (
                    <span aria-hidden="true">
                      {seller.username?.charAt(0).toUpperCase() || "S"}
                    </span>
                  )}
                </div>
                <div>
                  <p>Seller shop</p>
                  <h1>{seller.shopName}</h1>
                  <span>{seller.username}</span>
                </div>
              </div>
              <Link
                to="/shop"
                className="catalog-shop-header__back"
                aria-label="Back to all products"
                title="Back to all products"
              >
                ←
              </Link>
            </>
          ) : null}
        </section>
      )}

      <div className="catalog-heading">
        {productType && (
          <div className="catalog-type-heading">
            <p>Product type</p>
            <h1>{filtersQuery.data?.data?.name || "Products"}</h1>
          </div>
        )}
        {(category || productType) && (
          <button
            type="button"
            className="catalog-filter-button"
            aria-controls="catalog-filter-drawer"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen(true)}
          >
            <SlidersHorizontal size={18} strokeWidth={2} aria-hidden="true" />
            <span>Filter</span>
          </button>
        )}
      </div>

      {productsQuery.isLoading ? (
        <div
          className="catalog-loading"
          role="status"
          aria-label="Loading products"
        >
          <LoaderCircle
            className="catalog-loading__icon"
            aria-hidden="true"
          />
        </div>
      ) : products.length === 0 ? (
        <div className="prod-empty catalog-empty">
          <h3>Product not found</h3>
          <p className="prod-meta">Try another category or clear filters.</p>
        </div>
      ) : (
        <div className="catalog-grid">
          {products.map((item) => (
            <ProductCard key={item._id} item={item} />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="catalog-pagination">
          <button
            type="button"
            className="btn"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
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