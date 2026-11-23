
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import api from "../../api/axios";
import { getMyCart } from "../../api/cart";
import "../../styles/checkout.css";

const PAYMENT_METHODS = [
  {
    id: "COD",
    title: "Cash on Delivery (COD)",
    desc: "Pay in cash when the courier delivers your package.",
  },
  {
    id: "ABA_KHQR",
    title: "ABA Pay / KHQR",
    desc: "Scan KHQR or transfer via ABA Mobile.",
  },
];

export default function CheckoutPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  // 1. Load cart
  const {
    data: cartRes,
    isLoading: loadingCart,
    isError: cartError,
  } = useQuery({
    queryKey: ["cart"],
    queryFn: getMyCart,
  });

  // 2. Load user profile and addresses
  const {
    data: profileRes,
    isLoading: loadingProfile,
    isError: profileError,
  } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () =>
      api.get("/user/me").then((res) => res.data),
  });

  // 3. Load delivery companies supported by cart sellers
  const {
    data: deliveryRes,
    isLoading: loadingDeliveries,
    isError: deliveryError,
  } = useQuery({
    queryKey: ["checkout-deliveries"],
    queryFn: () =>
      api.get("/delivery/checkout").then((res) => res.data),
  });

  const cartData = cartRes?.data || {
    items: [],
    totalItems: 0,
    totalPrice: 0,
  };

  const items = cartData.items || [];
  const profile = profileRes?.data;
  const addresses = profile?.addresses || [];
  const deliveryCompanies = deliveryRes?.data || [];

  // 4. Checkout state
  const [selectedAddrId, setSelectedAddrId] = useState("");
  const [creatingNewAddr, setCreatingNewAddr] = useState(false);

  const [newAddr, setNewAddr] = useState({
    label: "Home",
    recipientName: "",
    phone: "",
    street: "",
    city: "",
    province: "",
    isDefault: false,
  });

  const [deliveryCompanyId, setDeliveryCompanyId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [orderNote, setOrderNote] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // 5. Prefill recipient information
  useEffect(() => {
    if (!profile) return;

    setNewAddr((prev) => ({
      ...prev,
      recipientName:
        prev.recipientName || profile.username || "",
      phone: prev.phone || profile.phone || "",
    }));
  }, [profile]);

  // 6. Automatically select default address
  useEffect(() => {
    if (!selectedAddrId && addresses.length > 0) {
      const defaultAddress =
        addresses.find((address) => address.isDefault) ||
        addresses[0];

      setSelectedAddrId(defaultAddress._id);
    }
  }, [addresses, selectedAddrId]);

  // 7. Automatically select first delivery company
  useEffect(() => {
    if (!deliveryCompanyId && deliveryCompanies.length > 0) {
      setDeliveryCompanyId(deliveryCompanies[0]._id);
    }
  }, [deliveryCompanies, deliveryCompanyId]);

  // 8. Save new address
  const saveAddressMutation = useMutation({
    mutationFn: () =>
      api
        .post("/user/me/addresses", {
          ...newAddr,
          recipientName: newAddr.recipientName.trim(),
          phone: newAddr.phone.trim(),
          street: newAddr.street.trim(),
          city: newAddr.city.trim(),
          province: newAddr.province.trim(),
        })
        .then((res) => res.data),

    onSuccess: (res) => {
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];

      const newest = list[list.length - 1];

      if (newest?._id) {
        setSelectedAddrId(newest._id);
      }

      setCreatingNewAddr(false);
      setErrMsg("");

      qc.invalidateQueries({
        queryKey: ["my-profile"],
      });
    },

    onError: (err) => {
      setErrMsg(
        err.response?.data?.message ||
          "Failed to save address."
      );
    },
  });

  // 9. Place order
  const placeOrderMutation = useMutation({
    mutationFn: (payload) =>
      api
        .post("/order/create", payload)
        .then((res) => res.data),

    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["cart"],
      });

      qc.invalidateQueries({
        queryKey: ["my-orders"],
      });

      navigate("/orders");
    },

    onError: (err) => {
      setErrMsg(
        err.response?.data?.message ||
          "Failed to place order."
      );
    },
  });

  // 10. Loading state
  if (loadingCart || loadingProfile || loadingDeliveries) {
    return (
      <div className="chk-page">
        <p>Loading checkout...</p>
      </div>
    );
  }

  // 11. Error state
  if (cartError || profileError || deliveryError) {
    return (
      <div className="chk-page">
        <div className="chk-error">
          Failed to load checkout information.
          Please refresh the page.
        </div>

        <Link to="/cart" className="btn-chk-primary">
          Back to Cart
        </Link>
      </div>
    );
  }

  // 12. Empty cart
  if (items.length === 0) {
    return (
      <div className="chk-page">
        <div className="chk-empty">
          <h2>Your cart is empty</h2>

          <p>
            Add products to your cart before checking out.
          </p>

          <Link to="/shop" className="btn-chk-primary">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  // 13. Calculate displayed totals
  const chosenDelivery =
    deliveryCompanies.find(
      (delivery) => delivery._id === deliveryCompanyId
    ) || null;

  const deliveryFee = chosenDelivery
    ? Number(chosenDelivery.fee) || 0
    : 0;

  const subtotal = Number(cartData.totalPrice) || 0;

  const grandTotal = (subtotal + deliveryFee).toFixed(2);

  // 14. Address form handler
  const handleAddressChange = (e) => {
    const { name, value, type, checked } = e.target;

    setNewAddr((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // 15. Place order handler
  const handlePlaceOrder = () => {
    setErrMsg("");

    if (!selectedAddrId) {
      setErrMsg("Please select or add a delivery address.");
      return;
    }

    const selectedAddressExists = addresses.some(
      (address) => address._id === selectedAddrId
    );

    if (!selectedAddressExists) {
      setErrMsg("Selected delivery address is invalid.");
      return;
    }

    if (!chosenDelivery) {
      setErrMsg("Please select a delivery company.");
      return;
    }

    if (!paymentMethod) {
      setErrMsg("Please select a payment method.");
      return;
    }

    placeOrderMutation.mutate({
      addressId: selectedAddrId,
      deliveryCompanyId: chosenDelivery._id,
      paymentMethod,
      note: orderNote.trim(),
    });
  };

  return (
    <div className="chk-page">
      {/* HEADER */}
      <div className="chk-header">
        <div>
          <h1>Checkout</h1>

          <p className="chk-subtitle">
            Complete your delivery details, courier, and payment method.
          </p>
        </div>

        <Link to="/cart" className="btn-chk-back">
          ← Back to Cart
        </Link>
      </div>

      {/* ERROR MESSAGE */}
      {errMsg && (
        <div className="chk-error">
          {errMsg}
        </div>
      )}

      <div className="chk-layout">
        {/* LEFT COLUMN */}
        <div className="chk-left-col">

          {/* 1. DELIVERY ADDRESS */}
          <section className="chk-card">
            <div className="chk-card-head">
              <h3>1. Delivery Address &amp; Contact</h3>

              <button
                type="button"
                className="btn-chk-link"
                onClick={() => {
                  setCreatingNewAddr((prev) => !prev);
                  setErrMsg("");
                }}
              >
                {creatingNewAddr
                  ? "Cancel"
                  : "+ Add New Address"}
              </button>
            </div>

            {creatingNewAddr || addresses.length === 0 ? (
              <form
                className="chk-addr-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  setErrMsg("");
                  saveAddressMutation.mutate();
                }}
              >
                <div className="chk-row-2">
                  <div>
                    <label htmlFor="addressLabel">
                      Label
                    </label>

                    <select
                      id="addressLabel"
                      name="label"
                      value={newAddr.label}
                      onChange={handleAddressChange}
                    >
                      <option value="Home">Home</option>
                      <option value="Office">Office</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="recipientName">
                      Recipient Name *
                    </label>

                    <input
                      id="recipientName"
                      type="text"
                      name="recipientName"
                      value={newAddr.recipientName}
                      onChange={handleAddressChange}
                      placeholder="Full name"
                      required
                    />
                  </div>
                </div>

                <div className="chk-row-2">
                  <div>
                    <label htmlFor="addressPhone">
                      Phone Number *
                    </label>

                    <input
                      id="addressPhone"
                      type="tel"
                      name="phone"
                      value={newAddr.phone}
                      onChange={handleAddressChange}
                      placeholder="e.g. 012 345 678"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="addressCity">
                      City / District *
                    </label>

                    <input
                      id="addressCity"
                      type="text"
                      name="city"
                      value={newAddr.city}
                      onChange={handleAddressChange}
                      placeholder="e.g. Banlung"
                      required
                    />
                  </div>
                </div>

                <div className="chk-row-2">
                  <div>
                    <label htmlFor="addressProvince">
                      Province
                    </label>

                    <input
                      id="addressProvince"
                      type="text"
                      name="province"
                      value={newAddr.province}
                      onChange={handleAddressChange}
                      placeholder="e.g. Ratanakiri"
                    />
                  </div>

                  <div>
                    <label htmlFor="addressStreet">
                      Street / Village / House No. *
                    </label>

                    <input
                      id="addressStreet"
                      type="text"
                      name="street"
                      value={newAddr.street}
                      onChange={handleAddressChange}
                      placeholder="Street, village, house number or landmark"
                      required
                    />
                  </div>
                </div>

                <label className="chk-default-address">
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={newAddr.isDefault}
                    onChange={handleAddressChange}
                  />

                  Set as my default address
                </label>

                <button
                  type="submit"
                  className="btn-chk-primary"
                  disabled={saveAddressMutation.isPending}
                >
                  {saveAddressMutation.isPending
                    ? "Saving Address..."
                    : "Save & Select Address"}
                </button>
              </form>
            ) : (
              <div className="chk-radio-list">
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`chk-radio-card ${
                      selectedAddrId === addr._id
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      value={addr._id}
                      checked={selectedAddrId === addr._id}
                      onChange={() =>
                        setSelectedAddrId(addr._id)
                      }
                    />

                    <div>
                      <div className="chk-address-title">
                        <strong>
                          {addr.label || "Address"}
                        </strong>

                        {addr.isDefault && (
                          <span className="chk-default-badge">
                            Default
                          </span>
                        )}
                      </div>

                      <p>
                        <strong>{addr.recipientName}</strong>
                        {" · "}
                        {addr.phone}
                      </p>

                      <p>
                        {addr.street}, {addr.city}
                        {addr.province
                          ? `, ${addr.province}`
                          : ""}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </section>

          {/* 2. DELIVERY COMPANY */}
          <section className="chk-card">
            <div className="chk-card-head">
              <h3>2. Select Delivery Company</h3>
            </div>

            {deliveryCompanies.length === 0 ? (
              <div className="chk-error">
                No delivery companies are currently available
                for the sellers in your cart.
              </div>
            ) : (
              <div className="chk-radio-list">
                {deliveryCompanies.map((delivery) => (
                  <label
                    key={delivery._id}
                    className={`chk-radio-card ${
                      deliveryCompanyId === delivery._id
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryCompany"
                      value={delivery._id}
                      checked={
                        deliveryCompanyId === delivery._id
                      }
                      onChange={() =>
                        setDeliveryCompanyId(delivery._id)
                      }
                    />

                    <div className="chk-delivery-info">
                      <strong>{delivery.name}</strong>

                      {delivery.description && (
                        <p>{delivery.description}</p>
                      )}

                      <span>
                        Delivery Fee: $
                        {(Number(delivery.fee) || 0).toFixed(2)}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </section>

          {/* 3. PAYMENT METHOD */}
          <section className="chk-card">
            <div className="chk-card-head">
              <h3>3. Payment Method</h3>
            </div>

            <div className="chk-radio-list">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method.id}
                  className={`chk-radio-card ${
                    paymentMethod === method.id
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method.id}
                    checked={paymentMethod === method.id}
                    onChange={() =>
                      setPaymentMethod(method.id)
                    }
                  />

                  <div>
                    <strong>{method.title}</strong>
                    <p>{method.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* 4. DELIVERY NOTE */}
          <section className="chk-card">
            <div className="chk-card-head">
              <h3>4. Additional Information</h3>
            </div>

            <div style={{ marginTop: 14 }}>
              <label htmlFor="orderNote">
                Delivery Note (Optional)
              </label>

              <input
                id="orderNote"
                type="text"
                className="chk-note-input"
                value={orderNote}
                onChange={(e) =>
                  setOrderNote(e.target.value)
                }
                placeholder="e.g. Call when arriving at the gate..."
              />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: ORDER SUMMARY */}
        <div className="chk-right-col">
          <section className="chk-card chk-summary">
            <h3>
              Order Summary ({cartData.totalItems ?? items.length} items)
            </h3>

            <div className="chk-summary-items">
              {items.map((item) => {
                const label = (item.combination || [])
                  .map((combination) => combination.value)
                  .filter(Boolean)
                  .join(" / ");

                return (
                  <div
                    key={item._id}
                    className="chk-summary-item"
                  >
                    <div>
                      <strong>
                        {item.name} × {item.quantity}
                      </strong>

                      {label && (
                        <p className="chk-item-variation">
                          {label}
                        </p>
                      )}
                    </div>

                    <span>
                      $
                      {Number(item.subtotal || 0).toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="chk-summary-row">
              <span>Items Subtotal</span>

              <strong>
                ${subtotal.toFixed(2)}
              </strong>
            </div>

            <div className="chk-summary-row">
              <span>
                Delivery (
                {chosenDelivery
                  ? chosenDelivery.name
                  : "None"}
                )
              </span>

              <strong>
                ${deliveryFee.toFixed(2)}
              </strong>
            </div>

            <div className="chk-summary-total">
              <span>Total Payment</span>

              <strong>${grandTotal}</strong>
            </div>

            <button
              type="button"
              className="btn-chk-place"
              disabled={
                !selectedAddrId ||
                !chosenDelivery ||
                placeOrderMutation.isPending
              }
              onClick={handlePlaceOrder}
            >
              {placeOrderMutation.isPending
                ? "Placing Order..."
                : `Place Order ($${grandTotal})`}
            </button>

            <p className="chk-secure-note">
              Please check your delivery address and order
              information before placing your order.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
