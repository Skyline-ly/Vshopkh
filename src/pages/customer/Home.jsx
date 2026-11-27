import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getPublicProductTypes, getPublicProducts } from "../../api/product";
import api from "../../api/axios";
import "../../styles/home.css";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

function getPrice(item) {
  if (item.minPrice == null) return "Price unavailable";
  if (item.minPrice === item.maxPrice) return money(item.minPrice);
  return `From ${money(item.minPrice)}`;
}

function ProductCard({ item }) {
  return (
    <Link to={`/products/${item._id}`} className="home-product-card">
      <div className="home-product-image">
        {item.image?.url ? (
          <img src={item.image.url} alt={item.name} loading="lazy" />
        ) : (
          <div className="home-product-no-image">No image available</div>
        )}
        {item.isSoldOut && <span className="home-sold-out">Sold out</span>}
      </div>
      <div className="home-product-info">
        <span className="home-product-brand">
          {item.brandName || item.brand?.name || "Marketplace"}
        </span>
        <h3>{item.name}</h3>
        <p className="home-product-price">{getPrice(item)}</p>
      </div>
    </Link>
  );
}

function ProductSection({ title, subtitle, products, loading }) {
  return (
    <section className="home-section">
      <div className="home-section-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <Link to="/shop" className="home-see-all">
          See all <span aria-hidden="true">→</span>
        </Link>
      </div>

      {loading ? (
        <div className="home-product-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="home-product-skeleton" key={index} />
          ))}
        </div>
      ) : products.length ? (
        <div className="home-product-grid">
          {products.map((item) => (
            <ProductCard key={item._id} item={item} />
          ))}
        </div>
      ) : (
        <div className="home-empty">
          <p>No products to show yet.</p>
          <Link to="/shop">Browse the shop</Link>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () =>
      api
        .get("/category/getAllCategory", {
          params: { isActive: "true", limit: 100 },
        })
        .then((r) => r.data.data || []),
  });

  const { data: productTypesRes, isLoading: typesLoading } = useQuery({
    queryKey: ["public-product-types"],
    queryFn: getPublicProductTypes,
  });

  const newProductsQuery = useQuery({
    queryKey: ["home-new-products"],
    queryFn: () => getPublicProducts({ page: 1, limit: 12, sort: "-createdAt" }),
  });

  const priceProductsQuery = useQuery({
    queryKey: ["home-price-products"],
    queryFn: () => getPublicProducts({ page: 1, limit: 8, sort: "minPrice" }),
  });

  const productTypes = productTypesRes?.data || [];
  const newProducts = newProductsQuery.data?.data || [];
  const priceProducts = priceProductsQuery.data?.data || [];
  const allLoadedProducts = [...newProducts, ...priceProducts];


  const thumbStyle = {
    width: 44,
    height: 44,
    objectFit: "cover",
    borderRadius: 10,
    flexShrink: 0,
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
  };

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-copy">
          <span className="home-eyebrow">WELCOME TO MYSTORE</span>
          <h1>
            Find something
            <br />
            you’ll love.
          </h1>
          <p>Discover great products from stores and sellers in one place.</p>
          <Link to="/shop" className="home-primary-button">
            Start shopping <span aria-hidden="true">→</span>
          </Link>
          <div className="home-hero-note">
            <span>✓</span> Explore products from multiple sellers
          </div>
        </div>
        <div className="home-hero-art" aria-hidden="true">
          <div className="home-art-circle" />
          <div className="home-art-card home-art-card-one">📱</div>
          <div className="home-art-card home-art-card-two">🎧</div>
          <div className="home-art-card home-art-card-three">⌚</div>
          <div className="home-art-label">
            Your next favorite
            <br />
            is waiting.
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="home-section home-categories-section">
        <div className="home-section-heading">
          <div>
            <h2>Shop by category</h2>
            <p>Explore products by what you need.</p>
          </div>
          <Link to="/shop" className="home-see-all">
            All products →
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="home-category-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div className="home-category-skeleton" key={i} />
            ))}
          </div>
        ) : categories.length ? (
          <div className="home-category-grid">
            {categories.map((category, index) => {
              const catImg =
                category.image?.url ||
                allLoadedProducts.find(
                  (p) =>
                    String(p.category?._id || p.category) ===
                    String(category._id)
                )?.image?.url;

              return (
                <Link
                  key={category._id}
                  to={`/shop?category=${encodeURIComponent(category._id)}`}
                  className="home-category-card"
                >
                  {catImg ? (
                    <img
                      src={catImg}
                      alt={category.name}
                      style={thumbStyle}
                      loading="lazy"
                    />
                  ) : (
                    <span className="home-category-emoji">
                      {categoryIcons[index % categoryIcons.length]}
                    </span>
                  )}
                  <span>{category.name}</span>
                  <span className="home-category-arrow" aria-hidden="true">
                    ↗
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="home-empty">
            <p>No categories available yet.</p>
          </div>
        )}
      </section>

      {/* Shop by Product Type */}
      <section className="home-section home-categories-section">
        <div className="home-section-heading">
          <div>
            <h2>Shop by product type</h2>
            <p>Jump straight to a specific type of item.</p>
          </div>
          <Link to="/shop" className="home-see-all">
            Browse all →
          </Link>
        </div>

        {typesLoading ? (
          <div className="home-category-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div className="home-category-skeleton" key={i} />
            ))}
          </div>
        ) : productTypes.length ? (
          <div className="home-category-grid">
            {productTypes.map((type, index) => {
              const params = new URLSearchParams();
              if (type.category?._id) {
                params.set("category", type.category._id);
              }
              params.set("productType", type._id);

              const typeImg =
                type.image?.url ||
                allLoadedProducts.find(
                  (p) =>
                    String(p.productType?._id || p.productType) ===
                    String(type._id)
                )?.image?.url;

              return (
                <Link
                  key={type._id}
                  to={`/shop?${params.toString()}`}
                  className="home-category-card"
                >
                  {typeImg ? (
                    <img
                      src={typeImg}
                      alt={type.name}
                      style={thumbStyle}
                      loading="lazy"
                    />
                  ) : (
                    <span className="home-category-emoji">
                      {typeIcons[index % typeIcons.length]}
                    </span>
                  )}
                  <div style={{ display: "grid", gap: 2 }}>
                    <span>{type.name}</span>
                    {type.category?.name && (
                      <small style={{ fontSize: 12, color: "#64748b" }}>
                        {type.category.name}
                      </small>
                    )}
                  </div>
                  <span className="home-category-arrow" aria-hidden="true">
                    ↗
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="home-empty">
            <p>No product types available yet.</p>
          </div>
        )}
      </section>

      <ProductSection
        title="New arrivals"
        subtitle="Fresh finds, recently added."
        products={newProducts.slice(0, 8)}
        loading={newProductsQuery.isLoading}
      />

      <ProductSection
        title="Explore more products"
        subtitle="Discover more items available on MyStore."
        products={priceProducts}
        loading={priceProductsQuery.isLoading}
      />
    </main>
  );
}
