import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("vending_token") || "");
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem("vending_user") || "null"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [activePage, setActivePage] = useState("Dashboard");
  const [products, setProducts] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Product management state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productName, setProductName] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productSaving, setProductSaving] = useState(false);
  const [productMessage, setProductMessage] = useState("");
  const [productError, setProductError] = useState("");

  // Machine management state
  const [showMachineForm, setShowMachineForm] = useState(false);
  const [editingMachine, setEditingMachine] = useState(null);
  const [machineName, setMachineName] = useState("");
  const [machineLocation, setMachineLocation] = useState("");
  const [machineSlots, setMachineSlots] = useState([
    { slotNumber: 1, product: "", capacity: "10", currentStock: "0" },
  ]);
  const [machineSaving, setMachineSaving] = useState(false);
  const [machineMessage, setMachineMessage] = useState("");
  const [machineError, setMachineError] = useState("");

  // Stock refill state
  const [selectedRefillSlot, setSelectedRefillSlot] = useState(null);
  const [refillProductId, setRefillProductId] = useState("");
  const [refillQuantity, setRefillQuantity] = useState("1");
  const [refillSaving, setRefillSaving] = useState(false);
  const [refillMessage, setRefillMessage] = useState("");
  const [refillError, setRefillError] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.token) {
        throw new Error(data.message || "Login failed");
      }
      sessionStorage.setItem("vending_token", data.token);
      sessionStorage.setItem("vending_user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setPassword("");
    } catch (err) {
      setLoginError(err.message || "Unable to connect to server");
    } finally {
      setLoginLoading(false);
    }
  };

  function handleLogout() {
    sessionStorage.removeItem("vending_token");
    sessionStorage.removeItem("vending_user");
    setToken("");
    setUser(null);
    setProducts([]);
    setMachines([]);
    setActivePage("Dashboard");
    setSelectedRefillSlot(null);
  }

  const fetchDashboardData = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [productResponse, machineResponse] = await Promise.all([
        fetch(`${API_URL}/products`, { headers }),
        fetch(`${API_URL}/machines`, { headers }),
      ]);
      const productData = await productResponse.json();
      const machineData = await machineResponse.json();
      if (productResponse.status === 401 || machineResponse.status === 401) {
        handleLogout();
        throw new Error("Your session expired. Please log in again.");
      }
      if (!productResponse.ok || !productData.success) {
        throw new Error(productData.message || "Could not load products");
      }
      if (!machineResponse.ok || !machineData.success) {
        throw new Error(machineData.message || "Could not load machines");
      }
      setProducts(productData.products || []);
      setMachines(machineData.machines || []);
    } catch (err) {
      setError(err.message || "Unable to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const productRequest = async (url, method = "GET", body = null) => {
    const response = await fetch(`${API_URL}${url}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body && { "Content-Type": "application/json" }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });
    const data = await response.json();
    if (response.status === 401) {
      handleLogout();
      throw new Error("Session expired. Please log in again.");
    }
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Operation failed");
    }
    return data;
  };

  const resetProductForm = () => {
    setProductName("");
    setProductCategory("");
    setProductPrice("");
    setProductDescription("");
    setEditingProduct(null);
    setShowProductForm(false);
    setProductError("");
  };

  const openAddProduct = () => {
    resetProductForm();
    setProductMessage("");
    setShowProductForm(true);
  };

  const openEditProduct = (product) => {
    setEditingProduct(product);
    setProductName(product.name || "");
    setProductCategory(product.category || "");
    setProductPrice(String(product.price ?? ""));
    setProductDescription(product.description || "");
    setProductError("");
    setProductMessage("");
    setShowProductForm(true);
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();
    setProductSaving(true);
    setProductError("");
    setProductMessage("");
    const isEditing = Boolean(editingProduct);
    const productData = {
      name: productName.trim(),
      category: productCategory.trim(),
      price: Number(productPrice),
      description: productDescription.trim(),
    };
    if (!productData.name || !productData.category || productPrice === "") {
      setProductError("Name, category and price are required.");
      setProductSaving(false);
      return;
    }
    if (!Number.isFinite(productData.price) || productData.price < 0) {
      setProductError("Enter a valid non-negative price.");
      setProductSaving(false);
      return;
    }
    try {
      if (isEditing) {
        await productRequest(`/products/${editingProduct._id}`, "PUT", productData);
      } else {
        await productRequest("/products", "POST", productData);
      }
      await fetchDashboardData();
      resetProductForm();
      setProductMessage(isEditing ? "Product updated successfully!" : "Product added successfully!");
    } catch (err) {
      setProductError(err.message);
    } finally {
      setProductSaving(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${product.name}"?`);
    if (!confirmed) return;
    setProductError("");
    setProductMessage("");
    try {
      const data = await productRequest(`/products/${product._id}`, "DELETE");
      await fetchDashboardData();
      setProductMessage(data.message || "Product deleted successfully!");
    } catch (err) {
      setProductError(err.message);
    }
  };

  const resetMachineForm = () => {
    setEditingMachine(null);
    setMachineName("");
    setMachineLocation("");
    setMachineSlots([{ slotNumber: 1, product: "", capacity: "10", currentStock: "0" }]);
    setShowMachineForm(false);
    setMachineError("");
  };

  const openEditMachine = (machine) => {
    setEditingMachine(machine);
    setMachineName(machine.name || "");
    setMachineLocation(machine.location || "");
    setMachineSlots([]);
    setMachineError("");
    setMachineMessage("");
    setShowMachineForm(true);
  };

  const handleDeleteMachine = async (machine) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${machine.name}"? Its machine record and all its slots will be deleted.`
    );
    if (!confirmed) return;
    setMachineError("");
    setMachineMessage("");
    try {
      const data = await productRequest(`/machines/${machine._id}`, "DELETE");
      await fetchDashboardData();
      setMachineMessage(data.message || "Machine deleted successfully!");
    } catch (err) {
      setMachineError(err.message);
    }
  };

  const addMachineSlot = () => {
    setMachineSlots((previous) => [
      ...previous,
      {
        slotNumber: Math.max(0, ...previous.map((slot) => slot.slotNumber)) + 1,
        product: "",
        capacity: "10",
        currentStock: "0",
      },
    ]);
  };

  const removeMachineSlot = (slotNumber) => {
    setMachineSlots((previous) => previous.filter((slot) => slot.slotNumber !== slotNumber));
  };

  const updateMachineSlot = (slotNumber, field, value) => {
    setMachineSlots((previous) =>
      previous.map((slot) =>
        slot.slotNumber === slotNumber ? { ...slot, [field]: value } : slot
      )
    );
  };

  const handleSaveMachine = async (event) => {
    event.preventDefault();
    setMachineSaving(true);
    setMachineError("");
    setMachineMessage("");
    const isEditing = Boolean(editingMachine);
    const slotsData = machineSlots.map((slot) => ({
      slotNumber: slot.slotNumber,
      product: slot.product || null,
      capacity: Number(slot.capacity),
      currentStock: Number(slot.currentStock),
    }));
    if (!machineName.trim() || !machineLocation.trim()) {
      setMachineError("Machine name and location are required.");
      setMachineSaving(false);
      return;
    }
    const invalidSlot =
      !isEditing &&
      slotsData.some(
        (slot) =>
          !Number.isInteger(slot.capacity) ||
          slot.capacity < 1 ||
          !Number.isInteger(slot.currentStock) ||
          slot.currentStock < 0 ||
          slot.currentStock > slot.capacity
      );
    if (invalidSlot) {
      setMachineError("Check slot capacity and stock. Stock cannot exceed capacity.");
      setMachineSaving(false);
      return;
    }
    try {
      const response = await fetch(
        isEditing ? `${API_URL}/machines/${editingMachine._id}` : `${API_URL}/machines`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isEditing
              ? { name: machineName.trim(), location: machineLocation.trim() }
              : { name: machineName.trim(), location: machineLocation.trim(), slots: slotsData }
          ),
        }
      );
      const data = await response.json();
      if (response.status === 401) {
        handleLogout();
        throw new Error("Session expired. Please log in again.");
      }
      if (!response.ok || !data.success) {
        throw new Error(
          data.message || (isEditing ? "Could not update machine." : "Could not create machine.")
        );
      }
      resetMachineForm();
      await fetchDashboardData();
      setMachineMessage(isEditing ? "Machine updated successfully!" : "Machine created successfully!");
    } catch (err) {
      setMachineError(err.message);
    } finally {
      setMachineSaving(false);
    }
  };

  const slots = useMemo(
    () =>
      machines.flatMap((machine) =>
        (machine.slots || []).map((slot) => ({
          ...slot,
          machineId: machine._id,
          machineName: machine.name,
          machineLocation: machine.location,
        }))
      ),
    [machines]
  );

  const handleRefillStock = async (event) => {
    event.preventDefault();
    setRefillError("");
    setRefillMessage("");
    if (!selectedRefillSlot) {
      setRefillError("Please select a slot to refill.");
      return;
    }
    const quantity = Number(refillQuantity);
    if (!refillProductId) {
      setRefillError("Please select a product.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setRefillError("Enter a valid positive whole number.");
      return;
    }
    const availableCapacity =
      Number(selectedRefillSlot.capacity) - Number(selectedRefillSlot.currentStock);
    if (quantity > availableCapacity) {
      setRefillError(`Only ${availableCapacity} units can be added.`);
      return;
    }
    setRefillSaving(true);
    try {
      const response = await fetch(
        `${API_URL}/machines/${selectedRefillSlot.machineId}/slots/${selectedRefillSlot.slotNumber}/refill`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ productId: refillProductId, quantity }),
        }
      );
      const data = await response.json();
      if (response.status === 401) {
        handleLogout();
        throw new Error("Session expired. Please log in again.");
      }
      if (response.status === 403) {
        throw new Error("Only technicians can refill machine stock.");
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Refill failed.");
      }
      await fetchDashboardData();
      setRefillMessage("Stock refilled successfully!");
      setSelectedRefillSlot(null);
      setRefillProductId("");
      setRefillQuantity("1");
    } catch (err) {
      setRefillError(err.message || "Unable to refill stock.");
    } finally {
      setRefillSaving(false);
    }
  };

  const productInventory = useMemo(
    () =>
      products.map((product) => {
        const matchingSlots = slots.filter((slot) => slot.product?._id === product._id);
        return {
          ...product,
          stock: matchingSlots.reduce((total, slot) => total + (Number(slot.currentStock) || 0), 0),
          capacity: matchingSlots.reduce((total, slot) => total + (Number(slot.capacity) || 0), 0),
        };
      }),
    [products, slots]
  );

  const totalStock = slots.reduce((total, slot) => total + (Number(slot.currentStock) || 0), 0);
  const totalCapacity = slots.reduce((total, slot) => total + (Number(slot.capacity) || 0), 0);
  const lowStockProducts = productInventory.filter((product) => product.stock <= 3);

  const navigation = [
    { name: "Dashboard", icon: "▦" },
    { name: "Products", icon: "▣" },
    { name: "Machines", icon: "▤" },
    { name: "Slots & Stock", icon: "▥" },
  ];

  if (!token) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="login-brand">
            <div className="brand-icon">V</div>
            <div>
              <h2>Vendora</h2>
              <span>STOCK MANAGEMENT</span>
            </div>
          </div>
          <h1>Welcome back!</h1>
          <p className="login-description">Sign in to manage your vending machine inventory.</p>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {loginError && <p className="error-message">{loginError}</p>}
          <button className="login-button" type="submit" disabled={loginLoading}>
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>
          <p className="login-footer">Vending Machine Stock Management System</p>
        </form>
      </div>
    );
  }

  if (user?.role === "customer") {
    return (
      <CustomerDashboard
        products={productInventory}
        machines={machines}
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">V</div>
          <div>
            <h2>Vendora</h2>
            <span>STOCK MANAGEMENT</span>
          </div>
        </div>
        <p className="menu-label">MAIN MENU</p>
        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "active" : ""}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span>Need help?</span>
            <p>Manage your vending inventory with ease.</p>
          </div>
          <div className="profile">
            <div className="avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
            <div>
              <strong>{user?.name || "User"}</strong>
              <span>{user?.role || "User"}</span>
            </div>
            <button className="logout-button" onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / {activePage}</p>
            <h1>{activePage}</h1>
          </div>
          <div className="top-actions">
            <div className="online-status"><span></span> System Online</div>
            <div className="top-avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
          </div>
        </header>

        {error && (
          <div className="api-error">
            <span>{error}</span>
            <button onClick={fetchDashboardData}>Retry</button>
          </div>
        )}
        {loading && <div className="loading-message">Loading live database data...</div>}

        {!loading && !error && (
          <>
            {activePage === "Dashboard" && (
              <>
                <section className="welcome">
                  <div>
                    <p className="eyebrow">OVERVIEW</p>
                    <h2>Welcome back, {user?.name || "User"}! 👋</h2>
                    <p>Here's what's happening with your vending machines today.</p>
                  </div>
                  <div className="welcome-icon">📊</div>
                </section>
                <section className="stats-grid">
                  <StatCard title="Total Machines" value={machines.length} note="Registered machines" icon="▤" />
                  <StatCard title="Total Products" value={products.length} note="Registered products" icon="▣" />
                  <StatCard title="Total Stock" value={totalStock} note={`Out of ${totalCapacity} total capacity`} icon="▥" />
                  <StatCard title="Low Stock Alerts" value={lowStockProducts.length} note="Products need attention" icon="⚠" warning />
                </section>
                <section className="content-grid">
                  <div className="panel machine-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Vending Machines</h3>
                        <p>Live registered machines</p>
                      </div>
                      <button className="light-button" onClick={() => setActivePage("Machines")}>View all →</button>
                    </div>
                    <div className="machine-list">
                      {machines.map((machine) => (
                        <div className="machine-row" key={machine._id}>
                          <div className="machine-icon">▤</div>
                          <div className="machine-info">
                            <strong>{machine.name}</strong>
                            <span>📍 {machine.location} · {(machine.slots || []).length} slots</span>
                          </div>
                          <span className="status">Registered</span>
                        </div>
                      ))}
                      {machines.length === 0 && <p className="empty-message">No machines registered.</p>}
                    </div>
                  </div>
                  <div className="panel alert-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Low Stock Alerts</h3>
                        <p>Products running low</p>
                      </div>
                      <span className="alert-count">{lowStockProducts.length}</span>
                    </div>
                    {lowStockProducts.map((product) => (
                      <div className="alert-row" key={product._id}>
                        <div>
                          <strong>{product.name}</strong>
                          <span>{product.category}</span>
                        </div>
                        <span className="stock-warning">{product.stock} left</span>
                      </div>
                    ))}
                    {lowStockProducts.length === 0 && <p className="empty-message">No low-stock products.</p>}
                  </div>
                </section>
                <ProductTable products={productInventory.slice(0, 5)} />
              </>
            )}

            {activePage === "Products" && (
              <section className="panel page-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Product Inventory</h3>
                    <p>Products registered in MongoDB</p>
                  </div>
                  <button className="primary-button" onClick={openAddProduct}>+ Add Product</button>
                </div>
                {productMessage && <p className="success-message">{productMessage}</p>}
                {productError && <p className="error-message">{productError}</p>}
                {showProductForm && (
                  <form className="product-form" onSubmit={handleSaveProduct}>
                    <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
                    <label htmlFor="product-name">Product name *</label>
                    <input id="product-name" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Pepsi" required />
                    <label htmlFor="product-category">Category *</label>
                    <input id="product-category" value={productCategory} onChange={(e) => setProductCategory(e.target.value)} placeholder="e.g. Cold Drink" required />
                    <label htmlFor="product-price">Price (₹) *</label>
                    <input id="product-price" type="number" min="0" step="0.01" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} placeholder="e.g. 40" required />
                    <label htmlFor="product-description">Description</label>
                    <textarea id="product-description" value={productDescription} onChange={(e) => setProductDescription(e.target.value)} placeholder="Optional product description" rows="3" />
                    {productError && <p className="error-message">{productError}</p>}
                    <div className="form-actions">
                      <button type="submit" className="primary-button" disabled={productSaving}>
                        {productSaving ? "Saving..." : editingProduct ? "Update Product" : "Save Product"}
                      </button>
                      <button type="button" className="light-button" onClick={resetProductForm} disabled={productSaving}>Cancel</button>
                    </div>
                  </form>
                )}
                <div className="panel-heading product-list-heading">
                  <div>
                    <h3>All Products</h3>
                    <p>{products.length} registered products</p>
                  </div>
                </div>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>CAPACITY</th><th>STATUS</th><th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productInventory.map((product) => {
                        const isLow = product.stock <= 3;
                        return (
                          <tr key={product._id}>
                            <td><strong>{product.name}</strong></td>
                            <td>{product.category}</td>
                            <td>₹{Number(product.price).toFixed(2)}</td>
                            <td>{product.stock}</td>
                            <td>{product.capacity}</td>
                            <td><span className={isLow ? "low-badge" : "good-badge"}>{isLow ? "Low Stock" : "In Stock"}</span></td>
                            <td>
                              <div className="action-buttons">
                                <button className="edit-button" onClick={() => openEditProduct(product)}>Edit</button>
                                <button className="delete-button" onClick={() => handleDeleteProduct(product)}>Delete</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {products.length === 0 && <p className="empty-message">No products registered.</p>}
              </section>
            )}

            {activePage === "Machines" && (
              <section className="panel page-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Machine Management</h3>
                    <p>Create and manage vending machines</p>
                  </div>
                  <button
                    className="primary-button"
                    onClick={() => {
                      resetMachineForm();
                      setMachineMessage("");
                      setShowMachineForm(true);
                    }}
                  >
                    + Add Machine
                  </button>
                </div>
                {machineMessage && <p className="success-message">{machineMessage}</p>}
                {machineError && <p className="error-message">{machineError}</p>}
                {showMachineForm && (
                  <form className="product-form machine-form" onSubmit={handleSaveMachine}>
                    <h3>{editingMachine ? "Edit Vending Machine" : "Add New Vending Machine"}</h3>
                    <label htmlFor="machine-name">Machine name *</label>
                    <input id="machine-name" value={machineName} onChange={(e) => setMachineName(e.target.value)} placeholder="e.g. Vending Machine 4" required />
                    <label htmlFor="machine-location">Location *</label>
                    <input id="machine-location" value={machineLocation} onChange={(e) => setMachineLocation(e.target.value)} placeholder="e.g. NIAT College Campus" required />
                    {!editingMachine && (
                      <>
                        <div className="machine-slot-heading">
                          <h3>Configure Slots</h3>
                          <button type="button" className="light-button" onClick={addMachineSlot}>+ Add Slot</button>
                        </div>
                        {machineSlots.map((slot) => (
                          <div className="machine-slot-form" key={slot.slotNumber}>
                            <div className="machine-slot-title">
                              <strong>Slot {slot.slotNumber}</strong>
                              {machineSlots.length > 1 && (
                                <button type="button" className="delete-button" onClick={() => removeMachineSlot(slot.slotNumber)}>Remove</button>
                              )}
                            </div>
                            <label htmlFor={`slot-product-${slot.slotNumber}`}>Product</label>
                            <select
                              id={`slot-product-${slot.slotNumber}`}
                              value={slot.product}
                              onChange={(e) => updateMachineSlot(slot.slotNumber, "product", e.target.value)}
                            >
                              <option value="">Empty slot</option>
                              {products.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}
                            </select>
                            <div className="slot-input-grid">
                              <div>
                                <label htmlFor={`capacity-${slot.slotNumber}`}>Capacity *</label>
                                <input id={`capacity-${slot.slotNumber}`} type="number" min="1" step="1" value={slot.capacity} onChange={(e) => updateMachineSlot(slot.slotNumber, "capacity", e.target.value)} required />
                              </div>
                              <div>
                                <label htmlFor={`stock-${slot.slotNumber}`}>Initial stock</label>
                                <input id={`stock-${slot.slotNumber}`} type="number" min="0" step="1" value={slot.currentStock} onChange={(e) => updateMachineSlot(slot.slotNumber, "currentStock", e.target.value)} required />
                              </div>
                            </div>
                          </div>
                        ))}
                        {machineError && <p className="error-message">{machineError}</p>}
                      </>
                    )}
                    <div className="form-actions">
                      <button type="submit" className="primary-button" disabled={machineSaving}>
                        {machineSaving ? "Saving..." : editingMachine ? "Update Machine" : "Save Machine"}
                      </button>
                      <button type="button" className="light-button" onClick={resetMachineForm} disabled={machineSaving}>Cancel</button>
                    </div>
                  </form>
                )}
                {machines.map((machine) => (
                  <div className="machine-row machine-page-row" key={machine._id}>
                    <div className="machine-icon">▤</div>
                    <div className="machine-info">
                      <strong>{machine.name}</strong>
                      <span>📍 {machine.location} · {(machine.slots || []).length} slots</span>
                    </div>
                    <div className="machine-row-actions">
                      <span className="status">Registered</span>
                      <button className="edit-button" onClick={() => openEditMachine(machine)}>Edit</button>
                      <button className="delete-button" onClick={() => handleDeleteMachine(machine)}>Delete</button>
                    </div>
                  </div>
                ))}
                {machines.length === 0 && <p className="empty-message">No machines registered.</p>}
              </section>
            )}

            {activePage === "Slots & Stock" && (
              <section className="panel page-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Slots & Stock</h3>
                    <p>Live slot stock and capacity from MongoDB</p>
                  </div>
                  <span className="table-total">{slots.length} slots</span>
                </div>
                {refillMessage && <p className="success-message">{refillMessage}</p>}
                {refillError && <p className="error-message">{refillError}</p>}
                {selectedRefillSlot && (
                  <form className="product-form" onSubmit={handleRefillStock}>
                    <h3>Refill Stock</h3>
                    <p>{selectedRefillSlot.machineName} — Slot {selectedRefillSlot.slotNumber}</p>
                    <label htmlFor="refill-product">Select Product *</label>
                    <select
                      id="refill-product"
                      value={refillProductId}
                      onChange={(e) => setRefillProductId(e.target.value)}
                      required
                    >
                      <option value="">Choose a product</option>
                      {products.map((product) => (
                        <option key={product._id} value={product._id}>{product.name}</option>
                      ))}
                    </select>
                    <label htmlFor="refill-quantity">Refill Quantity *</label>
                    <input
                      id="refill-quantity"
                      type="number"
                      min="1"
                      max={Number(selectedRefillSlot.capacity) - Number(selectedRefillSlot.currentStock)}
                      step="1"
                      value={refillQuantity}
                      onChange={(e) => setRefillQuantity(e.target.value)}
                      required
                    />
                    <p>
                      Available capacity: {Number(selectedRefillSlot.capacity) - Number(selectedRefillSlot.currentStock)}
                    </p>
                    <div className="form-actions">
                      <button type="submit" className="primary-button" disabled={refillSaving || products.length === 0}>
                        {refillSaving ? "Refilling..." : "Confirm Refill"}
                      </button>
                      <button
                        type="button"
                        className="light-button"
                        onClick={() => {
                          setSelectedRefillSlot(null);
                          setRefillError("");
                        }}
                        disabled={refillSaving}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>MACHINE</th><th>SLOT</th><th>PRODUCT</th><th>STOCK</th><th>CAPACITY</th><th>STATUS</th><th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slots.map((slot) => {
                        const isLow = slot.product && slot.currentStock <= 3;
                        return (
                          <tr key={slot._id}>
                            <td>{slot.machineName}</td>
                            <td>{slot.slotNumber}</td>
                            <td>{slot.product?.name || "Empty"}</td>
                            <td>{slot.currentStock}</td>
                            <td>{slot.capacity}</td>
                            <td>
                              <span className={!slot.product ? "" : isLow ? "low-badge" : "good-badge"}>
                                {!slot.product ? "Empty" : isLow ? "Low Stock" : "In Stock"}
                              </span>
                            </td>
                            <td>
                              <button
                                className="edit-button"
                                disabled={products.length === 0}
                                onClick={() => {
                                  setSelectedRefillSlot(slot);
                                  setRefillProductId(slot.product?._id || "");
                                  setRefillQuantity("1");
                                  setRefillError("");
                                  setRefillMessage("");
                                }}
                              >
                                Refill
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {slots.length === 0 && <p className="empty-message">No slots registered.</p>}
              </section>
            )}
          </>
        )}
        <footer>
          Vending Machine Stock Management System <span>•</span> Built with React
        </footer>
      </main>
    </div>
  );
}

function CustomerDashboard({ products, machines, user, onLogout }) {
  const [cart, setCart] = useState({});
  const [notice, setNotice] = useState("");
  const [toast, setToast] = useState("");

useEffect(() => {
  if (!toast) return;

  const timer = setTimeout(() => {
    setToast("");
  }, 2000);

  return () => clearTimeout(timer);
}, [toast]);
  const [activeTab, setActiveTab] = useState("shop");

  const cartItems = products
    .filter((product) => (cart[product._id] || 0) > 0)
    .map((product) => ({ ...product, quantity: cart[product._id] }));
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const updateQuantity = (product, change) => {
    setNotice("");
    setCart((previous) => {
      const current = previous[product._id] || 0;
      const next = Math.max(0, Math.min(product.stock, current + change));
      return { ...previous, [product._id]: next };
    });
  };
  const handleAddToCart = (product) => {
  updateQuantity(product, 1);
  setToast(`${product.name} added to cart successfully!`);
};
  const handleDemoCheckout = () => {
    setNotice("Demo only: your cart is ready, but orders and payments are not connected to the backend yet. No stock has been deducted.");
  };

  return (
    <div className="customer-app">
      <header className="customer-header">
        <div className="customer-brand">
          <div className="brand-icon">V</div>
          <div><h2>Vendora</h2><span>VENDING STORE</span></div>
        </div>
        <div className="customer-header-actions">
          <span className="customer-greeting">Hi, {user?.name || "Customer"}</span>
          <button className="customer-cart-button" onClick={() => setActiveTab("cart")}>🛒 Cart ({cartCount})</button>
          <button className="customer-logout" onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="customer-main">
        <section className="customer-hero">
          <div>
            <p className="eyebrow">QUICK • EASY • CONVENIENT</p>
            <h1>Good things, just a tap away.</h1>
            <p>Browse available products from our vending machines.</p>
          </div>
          <div className="customer-hero-icon">🥤</div>
        </section>

        <div className="customer-tabs">
          <button className={activeTab === "shop" ? "active" : ""} onClick={() => setActiveTab("shop")}>Shop products</button>
          <button className={activeTab === "cart" ? "active" : ""} onClick={() => setActiveTab("cart")}>My cart ({cartCount})</button>
        </div>

        {notice && <p className="customer-notice">{notice}</p>}

        {activeTab === "shop" && (
          <>
            <div className="customer-section-heading">
              <div><h2>Available products</h2><p>Live stock information from vending machines</p></div>
              <span>{products.filter((p) => p.stock > 0).length} available</span>
            </div>
            <div className="customer-product-grid">
              {products.map((product) => (
                <article className="customer-product-card" key={product._id}>
                  <div className="customer-product-art">🥤</div>
                  <div className="customer-product-details">
                    <span className="customer-category">{product.category || "Product"}</span>
                    <h3>{product.name}</h3>
                    <p className="customer-description">{product.description || "Available at our vending machines."}</p>
                    <div className="customer-product-bottom">
                      <strong>₹{Number(product.price || 0).toFixed(2)}</strong>
                      <span className={product.stock > 0 ? "customer-stock" : "customer-out-stock"}>
                        {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                      </span>
                    </div>
                    <button
                      className="customer-add-button"
                      onClick={() => handleAddToCart(product)}
                      disabled={product.stock <= 0 || (cart[product._id] || 0) >= product.stock}
                    >
                      {(cart[product._id] || 0) >= product.stock && product.stock > 0 ? "Stock limit reached" : "Add to cart"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {products.length === 0 && <p className="empty-message customer-empty">No products are listed yet.</p>}
          </>
        )}

        {activeTab === "cart" && (
          <section className="customer-cart-panel">
            <div className="customer-section-heading">
              <div><h2>Your shopping cart</h2><p>Review your selected products</p></div>
              <span>{cartCount} items</span>
            </div>
            {cartItems.length === 0 ? (
              <div className="customer-empty-cart"><div>🛒</div><h3>Your cart is empty</h3><p>Browse products and add something you like.</p><button className="primary-button" onClick={() => setActiveTab("shop")}>Continue shopping</button></div>
            ) : (
              <>
                <div className="customer-cart-list">
                  {cartItems.map((item) => (
                    <div className="customer-cart-row" key={item._id}>
                      <div className="customer-cart-art">🥤</div>
                      <div className="customer-cart-info"><strong>{item.name}</strong><span>₹{Number(item.price || 0).toFixed(2)} each</span></div>
                      <div className="customer-quantity">
                        <button onClick={() => updateQuantity(item, -1)} aria-label={`Remove one ${item.name}`}>−</button>
                        <strong>{item.quantity}</strong>
                        <button onClick={() => updateQuantity(item, 1)} disabled={item.quantity >= item.stock} aria-label={`Add one ${item.name}`}>+</button>
                      </div>
                      <strong className="customer-line-total">₹{(item.price * item.quantity).toFixed(2)}</strong>
                    </div>
                  ))}
                </div>
                <div className="customer-cart-summary">
                  <div><span>Subtotal</span><strong>₹{cartTotal.toFixed(2)}</strong></div>
                  <div><span>Total</span><strong>₹{cartTotal.toFixed(2)}</strong></div>
                  <button className="customer-checkout-button" onClick={handleDemoCheckout}>Proceed to checkout</button>
                  <p>Demo checkout only. No payment or stock update is performed.</p>
                </div>
              </>
            )}
          </section>
        )}

        <section className="customer-machine-strip">
          <strong>Our vending locations</strong>
          <span>{machines.length} machine{machines.length === 1 ? "" : "s"} registered</span>
          <div>{machines.map((machine) => <span key={machine._id}>📍 {machine.name} — {machine.location}</span>)}</div>
        </section>
      </main>
      <footer className="customer-footer">
  Vendora <span>•</span> Convenient vending, made simple
  </footer>

         {toast && (
        <div className="customer-toast">
          <span>✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, note, icon, warning }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${warning ? "warning-icon" : ""}`}>{icon}</div>
      <p>{title}</p>
      <h2>{value}</h2>
      <span>{note}</span>
    </div>
  );
}

function ProductTable({ products }) {
  return (
    <div className="panel product-panel">
      <div className="panel-heading">
        <div>
          <h3>Product Stock Overview</h3>
          <p>Current inventory levels from MongoDB</p>
        </div>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>CAPACITY</th><th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const isLow = product.stock <= 3;
              return (
                <tr key={product._id}>
                  <td><strong>{product.name}</strong></td>
                  <td>{product.category}</td>
                  <td>₹{product.price}</td>
                  <td>{product.stock}</td>
                  <td>{product.capacity}</td>
                  <td>
                    <span className={isLow ? "low-badge" : "good-badge"}>
                      {isLow ? "Low Stock" : "In Stock"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {products.length === 0 && <p className="empty-message">No products registered.</p>}
    </div>
  );
}

export default App;
