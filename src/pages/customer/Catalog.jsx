import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import {
    getPublicProductTypeFilters,
    getPublicProductTypes,
    getPublicProducts,
} from "../../api/product";
import "../../styles/product.css";

const DEFAULT_SORT = "-createdAt";

export default function Catalog() {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [productType, setProductType] = useState("");
    const [sort, setSort] = useState(DEFAULT_SORT);
    const [page, setPage] = useState(1);
    const [filterValues, setFilterValues] = useState({});
    const [appliedFilters, setAppliedFilters] = useState({});
    const [priceRange, setPriceRange] = useState({ minPrice: "", maxPrice: "" });
    const [appliedPriceRange, setAppliedPriceRange] = useState({
        minPrice: "",
        maxPrice: "",
    });

    const categoriesQuery = useQuery({
        queryKey: ["public-categories"],
        queryFn: () =>
            api
                .get("/category/getAllCategory", {
                    params: { isActive: "true", limit: 100 },
                })
                .then((response) => response.data.data || []),
    });

    const productTypesQuery = useQuery({
        queryKey: ["public-product-types"],
        queryFn: getPublicProductTypes,
    });

    const filtersQuery = useQuery({
        queryKey: ["public-product-type-filters", productType],
        queryFn: () => getPublicProductTypeFilters(productType),
        enabled: Boolean(productType),
    });

    const selectedAttributes = Object.fromEntries(
        Object.entries(appliedFilters).filter(([, value]) => value)
    );
    const params = {
        page,
        limit: 12,
        sort,
    };
    if (search.trim()) params.search = search.trim();
    if (category) params.category = category;
    if (productType) params.productType = productType;
    if (Object.keys(selectedAttributes).length) {
        params.attributes = JSON.stringify(selectedAttributes);
    }
    if (appliedPriceRange.minPrice) {
        params.minPrice = appliedPriceRange.minPrice;
    }
    if (appliedPriceRange.maxPrice) {
        params.maxPrice = appliedPriceRange.maxPrice;
    }

    const productsQuery = useQuery({
        queryKey: ["catalog-products", params],
        queryFn: () => getPublicProducts(params),
    });

    const categories = categoriesQuery.data || [];
    const productTypes = productTypesQuery.data?.data || [];
    const visibleProductTypes = productTypes.filter(
        (type) => !category || type.category?._id === category
    );
    const availableFilters = filtersQuery.data?.data?.attributes || [];
    const products = productsQuery.data?.data || [];
    const pagination = productsQuery.data?.pagination;

    const changeCategory = (value) => {
        setCategory(value);
        setProductType("");
        setFilterValues({});
        setAppliedFilters({});
        setPage(1);
    };

    const changeProductType = (value) => {
        setProductType(value);
        setFilterValues({});
        setAppliedFilters({});
        setPage(1);
    };

    const applyFilters = () => {
        setAppliedFilters(
            Object.fromEntries(
                Object.entries(filterValues).filter(([, value]) => value)
            )
        );
        setAppliedPriceRange(priceRange);
        setPage(1);
    };

    const clearFilters = () => {
        setSearch("");
        setCategory("");
        setProductType("");
        setSort(DEFAULT_SORT);
        setPage(1);
        setFilterValues({});
        setAppliedFilters({});
        setPriceRange({ minPrice: "", maxPrice: "" });
        setAppliedPriceRange({ minPrice: "", maxPrice: "" });
    };

    const requestError =
        categoriesQuery.error ||
        productTypesQuery.error ||
        filtersQuery.error ||
        productsQuery.error;

    return (
        <div className="prod-page catalog-page">
            <header className="prod-header">
                <div>
                    <h1>Shop</h1>
                    <p className="prod-meta">Browse products by category and type.</p>
                </div>
                <input
                    aria-label="Search products"
                    placeholder="Search products…"
                    value={search}
                    onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                    }}
                />
            </header>

            <section className="catalog-filters" aria-label="Product filters">
                <div className="catalog-filter-row">
                    <label>
                        Category
                        <select
                            value={category}
                            onChange={(event) => changeCategory(event.target.value)}
                            disabled={categoriesQuery.isLoading}
                        >
                            <option value="">All categories</option>
                            {categories.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Product type
                        <select
                            value={productType}
                            onChange={(event) => changeProductType(event.target.value)}
                            disabled={productTypesQuery.isLoading}
                        >
                            <option value="">All product types</option>
                            {visibleProductTypes.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Sort by
                        <select
                            value={sort}
                            onChange={(event) => {
                                setSort(event.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="-createdAt">Newest</option>
                            <option value="createdAt">Oldest</option>
                            <option value="name">Name (A–Z)</option>
                            <option value="-name">Name (Z–A)</option>
                            <option value="minPrice">Price (low to high)</option>
                            <option value="-minPrice">Price (high to low)</option>
                        </select>
                    </label>
                </div>

                {productType && (
                    <div className="catalog-attribute-filters">
                        {filtersQuery.isLoading && <p>Loading type filters…</p>}
                        {!filtersQuery.isLoading && availableFilters.length === 0 && (
                            <p className="prod-meta">
                                This product type has no available variant filters.
                            </p>
                        )}
                        {availableFilters.map(({ attribute, values }) => (
                            <label key={attribute._id}>
                                {attribute.name}
                                <select
                                    value={filterValues[attribute._id] || ""}
                                    onChange={(event) =>
                                        setFilterValues((current) => ({
                                            ...current,
                                            [attribute._id]: event.target.value,
                                        }))
                                    }
                                    disabled={!values.length}
                                >
                                    <option value="">Any {attribute.name.toLowerCase()}</option>
                                    {values.map((value) => (
                                        <option key={value} value={value}>
                                            {value}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ))}
                    </div>
                )}

                <div className="catalog-filter-row catalog-price-row">
                    <label>
                        Minimum price
                        <input
                            type="number"
                            min="0"
                            value={priceRange.minPrice}
                            onChange={(event) =>
                                setPriceRange((current) => ({
                                    ...current,
                                    minPrice: event.target.value,
                                }))
                            }
                            placeholder="Any"
                        />
                    </label>
                    <label>
                        Maximum price
                        <input
                            type="number"
                            min="0"
                            value={priceRange.maxPrice}
                            onChange={(event) =>
                                setPriceRange((current) => ({
                                    ...current,
                                    maxPrice: event.target.value,
                                }))
                            }
                            placeholder="Any"
                        />
                    </label>
                    <div className="catalog-filter-actions">
                        <button type="button" className="btn btn-primary" onClick={applyFilters}>
                            Apply filters
                        </button>
                        <button type="button" className="btn" onClick={clearFilters}>
                            Clear all
                        </button>
                    </div>
                </div>
            </section>

            {requestError && (
                <p className="alert-error" role="alert">
                    {requestError?.response?.data?.message ||
                        requestError?.message ||
                        "Some product filters or products could not be loaded."}
                </p>
            )}

            {productsQuery.isLoading ? (
                <p>Loading products…</p>
            ) : products.length ? (
                <div className="catalog-grid">
                    {products.map((product) => (
                        <Link
                            key={product._id}
                            to={`/products/${product._id}`}
                            className="prod-card catalog-card"
                        >
                            {product.image?.url ? (
                                <img
                                    src={product.image.url}
                                    alt={product.name}
                                    className="catalog-img"
                                />
                            ) : (
                                <div className="catalog-placeholder" aria-hidden="true" />
                            )}
                            <h2>{product.name}</h2>
                            <p className="prod-meta">
                                {product.productType?.name}
                                {product.category?.name ? ` · ${product.category.name}` : ""}
                            </p>
                            <p className="catalog-price">
                                {product.minPrice != null ? `$${product.minPrice}` : "Price unavailable"}
                                {product.maxPrice != null && product.maxPrice !== product.minPrice
                                    ? ` – $${product.maxPrice}`
                                    : ""}
                            </p>
                            <span className={product.isSoldOut ? "msg-danger" : "msg-ok"}>
                                {product.isSoldOut ? "Sold out" : `${product.totalStock} in stock`}
                            </span>
                        </Link>
                    ))}
                </div>
            ) : (
                !requestError && <p className="prod-meta">No products match these filters.</p>
            )}

            {pagination && pagination.totalPages > 1 && (
                <nav className="catalog-pagination" aria-label="Product pages">
                    <button
                        type="button"
                        className="btn"
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={page <= 1}
                    >
                        Previous
                    </button>
                    <span>
                        Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                        type="button"
                        className="btn"
                        onClick={() =>
                            setPage((current) => Math.min(pagination.totalPages, current + 1))
                        }
                        disabled={page >= pagination.totalPages}
                    >
                        Next
                    </button>
                </nav>
            )}
        </div>
    );
}
