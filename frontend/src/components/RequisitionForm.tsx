import React, { useState, ChangeEvent, FormEvent } from "react";

interface Item {
  itemName: string;
  itemCode: string;
  quantity: number;
  unit: string;
  purpose: string;
}

const RequisitionForm: React.FC = () => {
  // Header
  const [requisitionNo] = useState(`REQ-${Date.now()}`);
  const [date] = useState(new Date().toISOString().split("T")[0]);
  const [department, setDepartment] = useState("");
  const [requestedBy, setRequestedBy] = useState("");
  const [priority, setPriority] = useState("Normal");

  // Items
  const [items, setItems] = useState<Item[]>([
    { itemName: "", itemCode: "", quantity: 1, unit: "", purpose: "" },
  ]);

  // Approval
  const [approvedBy, setApprovedBy] = useState("");
  const [storeRemarks, setStoreRemarks] = useState("");

  const addItem = () =>
    setItems([
      ...items,
      { itemName: "", itemCode: "", quantity: 1, unit: "", purpose: "" },
    ]);

  const handleItemChange = (
    index: number,
    field: keyof Item,
    value: string | number
  ) => {
    const updatedItems = [...items];
    updatedItems[index][field] = value as never;
    setItems(updatedItems);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const payload = {
      requisitionNo,
      date,
      department,
      requestedBy,
      priority,
      items,
      approvedBy,
      storeRemarks,
    };

    try {
      const res = await fetch("http://localhost:4000/api/requisition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        alert("✅ Requisition submitted successfully");
      }
    } catch (err) {
      console.error("Submission error:", err);
    }
  };

  return (
    <div style={{ padding: 20, border: "1px solid #ccc", borderRadius: 8 }}>
      <h2>Store Requisition Form</h2>

      <form onSubmit={handleSubmit}>
        {/* Header */}
        <fieldset>
          <legend><strong>Header</strong></legend>

          <p><b>Requisition No:</b> {requisitionNo}</p>
          <p><b>Date:</b> {date}</p>

          <label>Department *</label>
          <input value={department} onChange={(e) => setDepartment(e.target.value)} required />

          <label>Requested By *</label>
          <input value={requestedBy} onChange={(e) => setRequestedBy(e.target.value)} required />

          <label>Priority *</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option>Low</option>
            <option>Normal</option>
            <option>Urgent</option>
          </select>
        </fieldset>

        <hr />

        {/* Items */}
        <fieldset>
          <legend><strong>Items Requested</strong></legend>

          {items.map((item, index) => (
            <div key={index} style={{ marginBottom: 10 }}>
              <input
                placeholder="Item Name"
                value={item.itemName}
                onChange={(e) => handleItemChange(index, "itemName", e.target.value)}
                required
              />

              <input
                placeholder="Item Code"
                value={item.itemCode}
                onChange={(e) => handleItemChange(index, "itemCode", e.target.value)}
                required
              />

              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) =>
                  handleItemChange(index, "quantity", Number(e.target.value))
                }
                required
              />

              <input
                placeholder="Unit"
                value={item.unit}
                onChange={(e) => handleItemChange(index, "unit", e.target.value)}
                required
              />

              <input
                placeholder="Purpose"
                value={item.purpose}
                onChange={(e) => handleItemChange(index, "purpose", e.target.value)}
                required
              />
            </div>
          ))}

          <button type="button" onClick={addItem}>
            + Add Item
          </button>
        </fieldset>

        <hr />

        {/* Approval */}
        <fieldset>
          <legend><strong>Approval Section</strong></legend>

          <label>Approved By</label>
          <input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} />

          <label>Storekeeper Remarks</label>
          <textarea value={storeRemarks} onChange={(e) => setStoreRemarks(e.target.value)} />
        </fieldset>

        <br />

        <button type="submit" style={{ padding: "10px 20px", background: "#4CAF50", color: "#fff" }}>
          Submit Requisition
        </button>
      </form>
    </div>
  );
};

export default RequisitionForm;
