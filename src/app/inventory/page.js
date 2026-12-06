
// "use client";

// import { useMemo, useState, useEffect, useCallback } from "react";
// import { apiRequest } from "@/services/api";
// import { toast } from "sonner";

// import {
//   Droplet,
//   Package,
//   AlertTriangle,
//   Clock,
//   Plus,
//   X,
// } from "lucide-react";

// import StatCard from "@/components/ui/statcard";
// import DataTable from "@/components/ui/datatable";
// import SearchBar from "@/components/ui/searchbar";
// import StatusBadge from "@/components/ui/statusbadge";
// import Modal from "@/components/ui/modal";
// import InventoryChart from "@/components/charts/inventorychart";
// import LoadingState from "@/components/ui/loadingstate";
// import ErrorState from "@/components/ui/errorstate";
// import EmptyState from "@/components/ui/emptystate";

// const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
// const components = ["RBC", "Platelets", "Plasma"];
// const statuses = ["All", "Healthy", "Low Stock", "Critical"];

// const inputClass =
//   "w-full rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100";

// export default function InventoryPage() {
//   // Inventory data
//   const [inventory, setInventory] = useState([]);
//   const [transactions, setTransactions] = useState([]);
//   const [activitySummary, setActivitySummary] = useState(null);
//   const [inventoryDate, setInventoryDate] = useState(null);

//   // Loading and error states
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(false);

//   // Search and filters
//   const [search, setSearch] = useState("");
//   const [componentFilter, setComponentFilter] = useState("All");
//   const [statusFilter, setStatusFilter] = useState("All");
//   const [groupFilter, setGroupFilter] = useState("All");

//   // Add Stock form modal
//   const [showModal, setShowModal] = useState(false);

//   // Add Stock confirmation modal
//   const [showConfirmAdd, setShowConfirmAdd] = useState(false);

//   // Date
//   const [today, setToday] = useState(null);
//   const [todayString, setTodayString] = useState("");

//   // Form
//   const [form, setForm] = useState({
//     group: "A+",
//     component: "RBC",
//     units: "",
//     expiry: "",
//   });

//   // Fetch inventory data
//   const fetchData = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(false);

//       const data = await apiRequest("/inventory/summary");

//       const inventoryRecords = (data.inventory || []).map(
//         (item, index) => ({
//           id: `${item.blood_group}-${item.component}-${index}`,
//           group: item.blood_group,
//           component: item.component,
//           units: Number(item.current_stock) || 0,
//         })
//       );

//       setInventory(inventoryRecords);
//       setActivitySummary(data.activity_summary || null);
//       setInventoryDate(data.inventory_date || null);

//     } catch (err) {
//       console.error("Inventory loading error:", err);

//       setError(true);
//       toast.error(err.message || "Failed to load inventory records!");

//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   // Load data when page opens
//   useEffect(() => {
//     fetchData();
//   }, [fetchData]);

//   // Get today's date
//   useEffect(() => {
//     const currentDate = new Date();
//     currentDate.setHours(0, 0, 0, 0);

//     const year = currentDate.getFullYear();
//     const month = String(currentDate.getMonth() + 1).padStart(2, "0");
//     const day = String(currentDate.getDate()).padStart(2, "0");

//     setToday(currentDate);
//     setTodayString(`${year}-${month}-${day}`);
//   }, []);

//   // Calculate stock status
//   function getStatus(item) {
//     if (item.units < 25) return "Critical";
//     if (item.units < 50) return "Low Stock";

//     return "Healthy";
//   }

  
//   // Statistics
//   const totalUnits = inventory.reduce(
//     (sum, item) => sum + item.units,
//     0
//   );

//   const lowStock = inventory.filter((item) => {
//     const status = getStatus(item);
//     return status === "Low Stock" || status === "Critical";
//   }).length;

//   const stats = [
//     {
//       title: "Total Blood Units",
//       value: totalUnits.toLocaleString("en-IN"),
//       icon: Droplet,
//       color: "text-red-600",
//       bg: "bg-red-50",
//     },
//     {
//       title: "Inventory Records",
//       value: inventory.length,
//       icon: Package,
//       color: "text-blue-600",
//       bg: "bg-blue-50",
//     },
//     {
//       title: "Low / Critical Stock",
//       value: lowStock,
//       icon: AlertTriangle,
//       color: "text-amber-600",
//       bg: "bg-amber-50",
//     },
//     {
//       title: "Expired Units (Historical 7 Days)",
//       value: activitySummary?.expired_units ?? 0,
//       icon: Clock,
//       color: "text-purple-600",
//       bg: "bg-purple-50",
//     },
//   ];

//   // Search and filter inventory
//   const filteredInventory = useMemo(() => {
//     return inventory.filter((item) => {
//       const matchesSearch =
//         item.group.toLowerCase().includes(search.toLowerCase()) ||
//         item.component.toLowerCase().includes(search.toLowerCase());

//       const matchesComponent =
//         componentFilter === "All" ||
//         item.component === componentFilter;

//       const matchesGroup =
//         groupFilter === "All" ||
//         item.group === groupFilter;

//       const matchesStatus =
//         statusFilter === "All" ||
//         getStatus(item) === statusFilter;

//       return (
//         matchesSearch &&
//         matchesComponent &&
//         matchesGroup &&
//         matchesStatus
//       );
//     });
//   }, [
//     inventory,
//     search,
//     componentFilter,
//     groupFilter,
//     statusFilter,
//     todayString,
//   ]);

//   // Reset form
//   function resetForm() {
//     setForm({
//       group: "A+",
//       component: "RBC",
//       units: "",
//       expiry: "",
//     });
//   }

//   // Step 1: Validate form and open confirmation dialog
//   function addStock(e) {
//     e.preventDefault();

//     const quantity = Number(form.units);

//     if (
//       !Number.isInteger(quantity) ||
//       quantity <= 0 ||
//       !form.expiry ||
//       !form.group ||
//       !form.component
//     ) {
//       toast.error("Please enter all valid stock details.");
//       return;
//     }

//     if (form.expiry < todayString) {
//       toast.error("Expiry date cannot be in the past.");
//       return;
//     }

//     toast.info("Please review the stock details.");

//     // Open confirmation dialog
//     setShowConfirmAdd(true);
//   }

//   // Step 2: Actually add stock after confirmation
//   function confirmAddStock() {
//     try {
//       const quantity = Number(form.units);

//       const existing = inventory.find(
//         (item) =>
//           item.group === form.group &&
//           item.component === form.component &&
//           item.expiry === form.expiry
//       );

//       if (existing) {
//         setInventory((prev) =>
//           prev.map((item) =>
//             item.id === existing.id
//               ? {
//                   ...item,
//                   units: item.units + quantity,
//                 }
//               : item
//           )
//         );
//       } else {
//         setInventory((prev) => [
//           ...prev,
//           {
//             id: Date.now(),
//             group: form.group,
//             component: form.component,
//             units: quantity,
//             expiry: form.expiry,
//           },
//         ]);
//       }

//       setTransactions((prev) => [
//         {
//           id: Date.now(),
//           action: "Stock Added",
//           group: `${form.group} ${form.component}`,
//           units: `+${quantity}`,
//           date: "Just now",
//         },
//         ...prev,
//       ]);

//       // Close both modals
//       setShowConfirmAdd(false);
//       setShowModal(false);

//       // Reset form
//       resetForm();

//       // Success notification
//       toast.success(
//         `${quantity} units of ${form.group} ${form.component} added successfully!`
//       );

//     } catch (err) {
//       console.error("Add stock error:", err);

//       toast.error("Failed to add blood stock. Please try again.");
//     }
//   }

//   // Cancel confirmation and return to form
//   function cancelConfirmAdd() {
//     setShowConfirmAdd(false);
//     setShowModal(false);

//     resetForm();

//     toast.info("Stock addition cancelled.");
//   }

//   // Clear filters
//   function clearFilters() {
//     setSearch("");
//     setComponentFilter("All");
//     setGroupFilter("All");
//     setStatusFilter("All");

//     toast.info("All filters cleared.");
//   }

//   return (
//     <div className="min-h-screen bg-slate-50 text-slate-800">
//       <main className="space-y-7 p-5 md:p-8">

//         {/* Header */}
//         <section className="flex flex-wrap items-center justify-between gap-4">
//           <div>
//             <h1 className="text-2xl font-bold">
//               Blood Inventory
//             </h1>

//             <p className="mt-1 text-sm text-gray-500">
//               Manage blood stock, components and expiry information.
//             </p>
//           </div>

//           <button
//             disabled
//             title="Stock updates will be enabled after the backend endpoint is implemented."
//             className="flex cursor-not-allowed items-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white opacity-50"
//           >
//             <Plus size={18} />
//             Add Blood Stock
//           </button>
//         </section>

//         {/* Loading / Error / Success */}
//         {loading ? (
//           <LoadingState message="Loading inventory records..." />
//         ) : error ? (
//           <ErrorState
//             title="Failed to Load Inventory"
//             message="Something went wrong while loading inventory records. Please try again."
//             onRetry={fetchData}
//           />
//         ) : (
//           <>
//             {/* Statistics */}
//             <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
//               {stats.map((stat) => (
//                 <StatCard
//                   key={stat.title}
//                   title={stat.title}
//                   value={stat.value}
//                   icon={stat.icon}
//                   color={stat.color}
//                   bg={stat.bg}
//                 />
//               ))}
//             </section>

//             {/* Inventory Chart */}
//             {inventory.length > 0 && (
//               <section className="grid grid-cols-1 gap-6">
//                 <InventoryChart />
//               </section>
//             )}

//             {/* Inventory Table */}
//             <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

//               <div className="flex flex-wrap items-center justify-between gap-4 p-5">
//                 <div>
//                   <h2 className="font-bold">
//                     Inventory Records
//                   </h2>

//                   <p className="mt-1 text-sm text-gray-500">
//                     Blood group-wise component inventory
//                   </p>
//                 </div>
//               </div>

//               {/* Search and Filters */}
//               <div className="flex flex-wrap gap-3 px-5 pb-5">

//                 <SearchBar
//                   value={search}
//                   onChange={setSearch}
//                   placeholder="Search blood group or component..."
//                   className="rounded-lg"
//                   inputClassName="border-slate-200"
//                 />

//                 <select
//                   value={groupFilter}
//                   onChange={(e) => setGroupFilter(e.target.value)}
//                   className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none"
//                 >
//                   <option value="All">All Blood Groups</option>

//                   {bloodGroups.map((group) => (
//                     <option key={group} value={group}>
//                       {group}
//                     </option>
//                   ))}
//                 </select>

//                 <select
//                   value={componentFilter}
//                   onChange={(e) => setComponentFilter(e.target.value)}
//                   className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none"
//                 >
//                   <option value="All">All Components</option>

//                   {components.map((component) => (
//                     <option key={component} value={component}>
//                       {component}
//                     </option>
//                   ))}
//                 </select>

//                 <select
//                   value={statusFilter}
//                   onChange={(e) => setStatusFilter(e.target.value)}
//                   className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none"
//                 >
//                   {statuses.map((status) => (
//                     <option key={status} value={status}>
//                       {status === "All" ? "All Statuses" : status}
//                     </option>
//                   ))}
//                 </select>

//                 <button
//                   onClick={clearFilters}
//                   className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
//                 >
//                   Clear Filters
//                 </button>

//               </div>

//               {/* Empty State */}
//               {inventory.length === 0 ? (
//                 <EmptyState
//                   title="No Inventory Records Found"
//                   message="There are currently no blood stock records. Add inventory records to see them here."
//                   actionLabel="Add Blood Stock"
//                   onAction={() => setShowModal(true)}
//                 />
//               ) : (
//                 <DataTable
//                   columns={[
//                     "Blood Group",
//                     "Component",
//                     "Available Units",
//                     "Stock Status",
//                   ]}
//                   data={filteredInventory}
//                   minWidth="750px"
//                   emptyMessage="No matching inventory records. Try changing your filters."
//                   renderRow={(item) => {
//                     const status = getStatus(item);

//                     return (
//                       <tr
//                         key={item.id}
//                         className="border-t transition hover:bg-slate-50"
//                       >
//                         <td className="px-5 py-4 font-bold">
//                           {item.group}
//                         </td>

//                         <td className="px-5 py-4">
//                           {item.component}
//                         </td>

//                         <td className="px-5 py-4 font-semibold">
//                           {item.units}
//                         </td>            

//                         <td className="px-5 py-4">
//                           <StatusBadge status={status} />
//                         </td>
//                       </tr>
//                     );
//                   }}
//                 />
//               )}

//               <div className="border-t px-5 py-4 text-xs text-gray-500">
//                 Showing {filteredInventory.length} of {inventory.length} records
//               </div>

//             </section>

//             {/* Recent Inventory Activity */}
//             <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

//               <div className="mb-5">
//                 <h2 className="font-bold">
//                   Recent Inventory Activity
//                 </h2>

//                 <p className="text-sm text-gray-500">
//                   {activitySummary?.period || "Historical activity summary"}
//                 </p>
//               </div>

//               <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

//                 {[
//                   {
//                     title: "Collected Units",
//                     value: activitySummary?.collected_units ?? 0,
//                     color: "text-green-600",
//                   },
//                   {
//                     title: "Issued Units",
//                     value: activitySummary?.issued_units ?? 0,
//                     color: "text-blue-600",
//                   },
//                   {
//                     title: "Expired Units",
//                     value: activitySummary?.expired_units ?? 0,
//                     color: "text-red-600",
//                   },
//                 ].map((item) => (

//                   <div key={item.title} className="rounded-xl bg-slate-50 p-4">

//                     <p className="text-sm text-gray-500">
//                       {item.title}
//                     </p>

//                     <p className={`mt-2 text-2xl font-bold ${item.color}`}>
//                       {Number(item.value).toLocaleString("en-IN")}
//                     </p>

//                   </div>

//                 ))}

//               </div>

//             </section>
//           </>
//         )}

//       </main>

//       {/* Add Stock Form Modal */}
//       {showModal && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

//           <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

//             <div className="mb-6 flex items-center justify-between">

//               <div>
//                 <h2 className="text-xl font-bold">
//                   Add Blood Stock
//                 </h2>

//                 <p className="text-sm text-gray-500">
//                   Enter the new blood stock details.
//                 </p>
//               </div>

//               <button
//                 type="button"
//                 onClick={() => setShowModal(false)}
//                 className="rounded-lg p-2 text-gray-500 hover:bg-slate-100"
//               >
//                 <X size={20} />
//               </button>

//             </div>

//             <form onSubmit={addStock} className="space-y-4">

//               {/* Blood Group */}
//               <div>
//                 <label className="mb-2 block text-sm font-medium">
//                   Blood Group
//                 </label>

//                 <select
//                   value={form.group}
//                   onChange={(e) =>
//                     setForm({ ...form, group: e.target.value })
//                   }
//                   className={inputClass}
//                 >
//                   {bloodGroups.map((group) => (
//                     <option key={group} value={group}>
//                       {group}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               {/* Component */}
//               <div>
//                 <label className="mb-2 block text-sm font-medium">
//                   Component
//                 </label>

//                 <select
//                   value={form.component}
//                   onChange={(e) =>
//                     setForm({ ...form, component: e.target.value })
//                   }
//                   className={inputClass}
//                 >
//                   {components.map((component) => (
//                     <option key={component} value={component}>
//                       {component}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               {/* Form Fields */}
//               {[
//                 {
//                   name: "units",
//                   label: "Number of Units",
//                   type: "number",
//                   placeholder: "Enter quantity",
//                   min: "1",
//                 },
//                 {
//                   name: "expiry",
//                   label: "Expiry Date",
//                   type: "date",
//                   min: todayString || undefined,
//                 },
//               ].map((field) => (
//                 <div key={field.name}>

//                   <label className="mb-2 block text-sm font-medium">
//                     {field.label}
//                   </label>

//                   <input
//                     type={field.type}
//                     min={field.min}
//                     required
//                     placeholder={field.placeholder}
//                     value={form[field.name]}
//                     onChange={(e) =>
//                       setForm({
//                         ...form,
//                         [field.name]: e.target.value,
//                       })
//                     }
//                     className={inputClass}
//                   />

//                 </div>
//               ))}

//               <button
//                 type="submit"
//                 className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white hover:bg-red-700"
//               >
//                 Add Stock
//               </button>

//             </form>

//           </div>
//         </div>
//       )}

//       {/* Add Stock Confirmation Modal */}
//       <Modal
//         isOpen={showConfirmAdd}
//         title="Confirm Stock Addition?"
//         onClose={cancelConfirmAdd}
//         onConfirm={confirmAddStock}
//         confirmText="Confirm Add"
//       >
//         <div className="space-y-3">
//           <p>
//             Are you sure you want to add the following blood stock?
//           </p>

//           <div className="rounded-lg bg-slate-50 p-3 space-y-2">
//             <p>
//               <strong>Blood Group:</strong> {form.group}
//             </p>

//             <p>
//               <strong>Component:</strong> {form.component}
//             </p>

//             <p>
//               <strong>Quantity:</strong> {form.units} units
//             </p>

//             <p>
//               <strong>Expiry Date:</strong> {form.expiry}
//             </p>
//           </div>

//           <p className="text-xs text-slate-500">
//             Please verify these details before updating the inventory.
//           </p>
//         </div>
//       </Modal>

//     </div>
//   );
// }










"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Droplet,
  Package,
  AlertTriangle,
  Clock,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { apiRequest } from "@/services/api";
import StatCard from "@/components/ui/statcard";
import DataTable from "@/components/ui/datatable";
import SearchBar from "@/components/ui/searchbar";
import StatusBadge from "@/components/ui/statusbadge";
import LoadingState from "@/components/ui/loadingstate";
import ErrorState from "@/components/ui/errorstate";
import EmptyState from "@/components/ui/emptystate";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const components = ["RBC", "Platelets", "Plasma"];
const statuses = ["All", "Healthy", "Low Stock", "Critical"];

const numberFormatter = new Intl.NumberFormat("en-IN");

export default function InventoryPage() {
  // Inventory data from backend
  const [inventory, setInventory] = useState([]);
  const [activitySummary, setActivitySummary] = useState(null);
  const [inventoryDate, setInventoryDate] = useState(null);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Search and filters
  const [search, setSearch] = useState("");
  const [componentFilter, setComponentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [groupFilter, setGroupFilter] = useState("All");

  // Fetch inventory from FastAPI
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);

      const data = await apiRequest("/inventory/summary");

      const inventoryRecords = (data.inventory || []).map(
        (item, index) => ({
          id: `${item.blood_group}-${item.component}-${index}`,
          group: item.blood_group,
          component: item.component,
          units: Number(item.current_stock) || 0,
        })
      );

      setInventory(inventoryRecords);
      setActivitySummary(data.activity_summary || null);
      setInventoryDate(data.inventory_date || null);
    } catch (err) {
      console.error("Inventory loading error:", err);

      setError(true);
      toast.error(
        err.message || "Failed to load inventory records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data when page opens
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate stock status using simple unit thresholds
  function getStatus(item) {
    if (item.units < 25) return "Critical";
    if (item.units < 50) return "Low Stock";

    return "Healthy";
  }

  // Calculate total inventory units
  const totalUnits = inventory.reduce(
    (sum, item) => sum + item.units,
    0
  );

  // Calculate low and critical stock records
  const lowStockCount = inventory.filter((item) => {
    const status = getStatus(item);

    return status === "Low Stock" || status === "Critical";
  }).length;

  // Inventory statistics
  const stats = [
    {
      title: "Total Blood Units",
      value: numberFormatter.format(totalUnits),
      icon: Droplet,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Inventory Records",
      value: numberFormatter.format(inventory.length),
      icon: Package,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Low / Critical Stock",
      value: numberFormatter.format(lowStockCount),
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      title: "Expired Units (Historical 7 Days)",
      value: numberFormatter.format(
        activitySummary?.expired_units ?? 0
      ),
      icon: Clock,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
  ];

  // Search and filter inventory
  const filteredInventory = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return inventory.filter((item) => {
      const matchesSearch =
        item.group.toLowerCase().includes(normalizedSearch) ||
        item.component.toLowerCase().includes(normalizedSearch);

      const matchesComponent =
        componentFilter === "All" ||
        item.component === componentFilter;

      const matchesGroup =
        groupFilter === "All" ||
        item.group === groupFilter;

      const matchesStatus =
        statusFilter === "All" ||
        getStatus(item) === statusFilter;

      return (
        matchesSearch &&
        matchesComponent &&
        matchesGroup &&
        matchesStatus
      );
    });
  }, [
    inventory,
    search,
    componentFilter,
    groupFilter,
    statusFilter,
  ]);

  // Clear all filters
  function clearFilters() {
    setSearch("");
    setComponentFilter("All");
    setGroupFilter("All");
    setStatusFilter("All");
  }

  // Historical activity cards
  const activityCards = [
    {
      title: "Units Collected",
      value: activitySummary?.collected_units ?? 0,
      icon: Droplet,
      iconClass: "text-green-600 bg-green-50",
    },
    {
      title: "Units Issued",
      value: activitySummary?.issued_units ?? 0,
      icon: Package,
      iconClass: "text-blue-600 bg-blue-50",
    },
    {
      title: "Units Expired",
      value: activitySummary?.expired_units ?? 0,
      icon: Clock,
      iconClass: "text-purple-600 bg-purple-50",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <main className="space-y-7 p-5 md:p-8">

        {/* Page Header */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Blood Inventory
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              View blood-group and component-wise stock availability.
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Inventory snapshot date:{" "}
              <span className="font-semibold text-slate-700">
                {inventoryDate || "Not available"}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            {loading ? "Refreshing..." : "Refresh Inventory"}
          </button>
        </section>

        {/* Loading / Error / Success */}
        {loading ? (
          <LoadingState message="Loading inventory records..." />
        ) : error ? (
          <ErrorState
            title="Failed to Load Inventory"
            message="The inventory API could not be reached. Check that the FastAPI server is running, then retry."
            onRetry={fetchData}
          />
        ) : (
          <>
            {/* Statistics */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <StatCard
                  key={stat.title}
                  title={stat.title}
                  value={stat.value}
                  icon={stat.icon}
                  color={stat.color}
                  bg={stat.bg}
                />
              ))}
            </section>

            {/* Inventory Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">
                    Inventory Records
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Blood-group-wise component stock from the backend.
                  </p>
                </div>

                <span className="text-sm text-gray-500">
                  {filteredInventory.length} of {inventory.length} records
                </span>
              </div>

              {/* Search and Filters */}
              <div className="mb-5 flex flex-wrap gap-3">

                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search blood group or component..."
                  className="rounded-lg"
                  inputClassName="border-slate-200"
                />

                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none"
                  aria-label="Filter by blood group"
                >
                  <option value="All">
                    All Blood Groups
                  </option>

                  {bloodGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>

                <select
                  value={componentFilter}
                  onChange={(e) => setComponentFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none"
                  aria-label="Filter by component"
                >
                  <option value="All">
                    All Components
                  </option>

                  {components.map((component) => (
                    <option key={component} value={component}>
                      {component}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none"
                  aria-label="Filter by stock status"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status === "All"
                        ? "All Statuses"
                        : status}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Clear Filters
                </button>

              </div>

              {/* Empty State / Data Table */}
              {inventory.length === 0 ? (
                <EmptyState
                  title="No Inventory Records Found"
                  message="The inventory API returned no stock records."
                />
              ) : (
                <DataTable
                  columns={[
                    "Blood Group",
                    "Component",
                    "Available Units",
                    "Stock Status",
                  ]}
                  data={filteredInventory}
                  minWidth="600px"
                  emptyMessage="No matching inventory records. Try changing your filters."
                  renderRow={(item) => {
                    const status = getStatus(item);

                    return (
                      <tr
                        key={item.id}
                        className="border-t transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 font-bold">
                          {item.group}
                        </td>

                        <td className="px-5 py-4">
                          {item.component}
                        </td>

                        <td className="px-5 py-4 font-semibold">
                          {numberFormatter.format(item.units)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={status} />
                        </td>
                      </tr>
                    );
                  }}
                />
              )}
            </section>

            {/* Historical Inventory Activity */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="mb-5">
                <h2 className="font-bold">
                  Historical Inventory Activity
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {activitySummary?.period ||
                    "Historical activity period not available"}
                </p>

                {activitySummary?.start_date &&
                  activitySummary?.end_date && (
                    <p className="mt-1 text-xs text-gray-400">
                      {activitySummary.start_date} to{" "}
                      {activitySummary.end_date}
                    </p>
                  )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {activityCards.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-4 rounded-xl border border-slate-100 p-4"
                    >
                      <div
                        className={`rounded-lg p-3 ${item.iconClass}`}
                      >
                        <Icon size={20} />
                      </div>

                      <div>
                        <p className="text-sm text-gray-500">
                          {item.title}
                        </p>

                        <p className="mt-1 text-xl font-bold">
                          {numberFormatter.format(item.value)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Data Source Note */}
            <p className="text-xs leading-5 text-slate-500">
              Note: The inventory snapshot currently comes from the
              latest available historical dataset record. The stock-status
              labels use simple unit thresholds and are not the ML
              risk-engine results. Batch expiry dates and live stock-update
              transactions are not currently provided by this API.
            </p>
          </>
        )}
      </main>
    </div>
  );
}