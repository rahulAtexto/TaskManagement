import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { usePopup } from "../utils/PopupContext";
import { useNavigate } from "react-router-dom";



function ClientAdd() {
  const { showPopup } = usePopup();
  const navigate = useNavigate();
  
  const token = localStorage.getItem("token");

  const [form, setForm] = useState({
    client_name: "",
    username: "",
    password: "",
    confirm_password: "",
    address: "",
    pincode: "",
    city: "",
    state: "",
    country: "",
  });

  const [contacts, setContacts] = useState([
    { person_name: "", mobile_no: "", email_id: "" },
  ]);

  const [userPermissions, setUserPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const canAdd = useMemo(() => 
    userPermissions.includes("client_add"), 
    [userPermissions]
  );

  useEffect(() => {
    fetchUserPermissions();
  }, [token]);

  const fetchUserPermissions = async () => {
    try {
      if (!token) return;
    const res = await axios.get("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUserPermissions(res.data.permissions || []);
    } catch (err) {
      console.error(err);
    }
  };

  /* ================= VALIDATION ================= */
 /* ================= VALIDATION ================= */
const validate = () => {
  // Client Name - Required + Minimum 2 characters
  if (!form.client_name || !form.client_name.trim()) {
    return "Client name is required";
  }
  if (form.client_name.trim().length < 2) {
    return "Client name must be at least 2 characters long";
  }

  // Username - Required + Minimum 2 characters
  if (!form.username || !form.username.trim()) {
    return "Username is required";
  }
  if (form.username.trim().length < 2) {
    return "Username must be at least 2 characters long";
  }

  // Password - Required
  if (!form.password) {
    return "Password is required";
  }

  // Confirm Password
  if (form.password !== form.confirm_password) {
    return "Passwords do not match";
  }

  return null;
};

  /* ================= CONTACT HANDLERS ================= */
  const addRow = () => {
    setContacts([...contacts, { person_name: "", mobile_no: "", email_id: "" }]);
  };

  const removeRow = (index) => {
    const updated = contacts.filter((_, i) => i !== index);
    setContacts(updated.length ? updated : [{ person_name: "", mobile_no: "", email_id: "" }]);
  };

  const handleContactChange = (index, field, value) => {
    const updated = [...contacts];
    updated[index][field] = value;
    setContacts(updated);
  };

  /* ================= SUBMIT ================= */
  const submit = async () => {
    setError("");
    setFieldErrors({});

    if (!canAdd) {
      setError("You don't have permission to add new clients.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setLoading(true);

    try {
      const payload = {
        client_name: form.client_name.trim(),
        username: form.username.trim(),
        password: form.password,
        address: form.address.trim() || null,
        pincode: form.pincode.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        country: form.country.trim() || null,
        contacts: contacts.filter((c) => c.person_name.trim() !== ""),
      };

      await axios.post(
        "/api/clients",
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      showPopup("Client created successfully", "success");

      // Reset form
      setForm({
        client_name: "",
        username: "",
        password: "",
        confirm_password: "",
        address: "",
        pincode: "",
        city: "",
        state: "",
        country: "",
      });
      setContacts([{ person_name: "", mobile_no: "", email_id: "" }]);

      navigate("/client-list");
    } catch (err) {
      console.error("FULL BACKEND ERROR:", err.response?.data);

      let errorMessage = "Failed to create client";

      const data = err.response?.data;
      if (data?.detail) {
        if (typeof data.detail === "string") {
          errorMessage = data.detail;
        } else if (Array.isArray(data.detail)) {
          const newFieldErrors = {};

          data.detail.forEach((item) => {
            if (item.loc && item.msg) {
              let field = item.loc[item.loc.length - 1];
              let message = item.msg;

              // User-friendly messages (same as UserAdd)
              if (message.includes("uppercase")) {
                message = "Password must contain at least one uppercase letter";
              } else if (message.includes("digit")) {
                message = "Password must contain at least one digit";
              } else if (message.includes("at least 8")) {
                message = "Password must be at least 8 characters long";
              } else if (message.includes("Passwords do not match")) {
                message = "Passwords do not match";
                field = "confirm_password";
              } else if (message.includes("required")) {
                message = "This field is required";
              }

              newFieldErrors[field] = message;
            }
          });
          setFieldErrors(newFieldErrors);
        }
      }

      setError(errorMessage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setLoading(false);
    }
  };

  /* ================= REUSABLE FIELD RENDERER (exactly like UserAdd style) ================= */
  const renderField = (label, key, options = {}) => {
    const { type = "text", required = true, isTextarea = false, colSpan = false } = options;
    const errMsg = fieldErrors[key] || "";

    const inputClass = `w-full px-3 py-2 rounded-lg border bg-gray-50 transition
      ${errMsg ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-blue-500"}`;

    return (

      <div className={`space-y-1 ${colSpan ? "md:col-span-2" : ""}`}>
        <label className="text-sm font-medium text-gray-600">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        {isTextarea ? (
          <textarea
            rows={2}
            value={form[key] || ""}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className={inputClass}
            disabled={!canAdd}
          />
        ) : (
          <input
            type={type}
            value={form[key] || ""}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className={inputClass}
            disabled={!canAdd}
          />
        )}
        {errMsg && <p className="text-red-600 text-xs mt-1 font-medium">{errMsg}</p>}
      </div>
    );
  };

  return (

      <div className="min-h-screen p-6 relative z-10">

      <div className="max-w-5xl mx-auto space-y-6">

        {/* HEADER - exactly like UserAdd */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-6 shadow">
          <h2 className="text-2xl font-semibold">Create Client</h2>
          <p className="text-sm opacity-90 mt-1">
            Fill all required fields to create a new client
          </p>
        </div>

        {/* Global Error - exactly like UserAdd */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* NO PERMISSION - exactly like UserAdd */}
        {!canAdd && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl text-sm text-center">
            You don't have permission to create new clients.
          </div>
        )}

        {/* MAIN FORM CARD - exactly like UserAdd */}
        <div className="bg-white rounded-2xl shadow p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Client Code (auto-generated) */}
            <div className="space-y-1 md:col-span-2">
              <label className="text-sm font-medium text-gray-600">
                Client Code
              </label>
              <input
                value="Auto Generated"
                disabled
                className="w-full px-3 py-2 rounded-lg border bg-gray-100 text-gray-600"
              />
            </div>

            {/* Client Name */}
            {renderField("Client Name", "client_name")}

            {/* Username */}
            {renderField("Username", "username")}

            {/* Password */}
            {renderField("Password", "password", { type: "password" })}

            {/* Confirm Password */}
            {renderField("Confirm Password", "confirm_password", { type: "password" })}

            {/* Password Requirement Note - exactly like UserAdd */}
            <div className="md:col-span-2 text-xs text-gray-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
              <strong>Password Requirements:</strong> Minimum 8 characters, at least 1 uppercase letter and 1 number.
            </div>

            {/* Address (textarea + full width) */}
            {renderField("Address", "address", { required: false, isTextarea: true, colSpan: true })}

            {/* Location Fields */}
            {["pincode", "city", "state", "country"].map((field) => {
              const label = field === "pincode" ? "Pincode" : field.charAt(0).toUpperCase() + field.slice(1);
              return renderField(label, field, { required: false });
            })}

          </div>
        </div>

        {/* CONTACT TABLE - styled to match the rest of the UI */}
        <div className="bg-white rounded-2xl shadow p-6">
          <h3 className="text-md font-semibold text-gray-700 mb-4">
            Contact Persons (Optional)
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-blue-50">
                <tr>
                  <th className="px-4 py-2 text-left">Person Name</th>
                  <th className="px-4 py-2 text-left">Mobile</th>
                  <th className="px-4 py-2 text-left">Email</th>
                  <th className="px-4 py-2 text-center">Action</th>
                </tr>
              </thead>

              <tbody>
                {contacts.map((contact, index) => (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-2">
                      <input
                        className="w-full px-3 py-2 border rounded-lg bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500"
                        value={contact.person_name}
                        onChange={(e) => handleContactChange(index, "person_name", e.target.value)}
                        disabled={!canAdd}
                      />
                    </td>
                         <td className="px-4 py-2">
  <input
    type="tel"
    placeholder="+919876543210"
    className="w-full px-3 py-2 border rounded-lg bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500"
    value={contact.mobile_no}
    onChange={(e) => {
      let value = e.target.value;

      // Allow only + and digits
      value = value.replace(/[^\d+]/g, "");

      // Only one + at start
      if (value.includes("+")) {
        value = "+" + value.replace(/\+/g, "").replace(/^\+/, "");
      }

      // Max 15 digits excluding +
      const digitsOnly = value.replace(/\D/g, "");
      if (digitsOnly.length > 15) return;

      handleContactChange(index, "mobile_no", value);
    }}
    onBlur={(e) => {
      const digitsOnly = e.target.value.replace(/\D/g, "");

      if (
        e.target.value &&
        (digitsOnly.length < 8 || digitsOnly.length > 15)
      ) {
        showPopup(
          "Phone number must be between 8 and 15 digits",
          "error"
        );
      }
    }}
    disabled={!canAdd}
  />
</td>
          <td className="px-4 py-2">
                      <input
                        className="w-full px-3 py-2 border rounded-lg bg-gray-50 border-gray-300 focus:ring-2 focus:ring-blue-500"
                        value={contact.email_id}
                        onChange={(e) => handleContactChange(index, "email_id", e.target.value)}
                        disabled={!canAdd}
                      />
                    </td>             
                    <td className="px-4 py-2 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => removeRow(index)}
                          className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                          disabled={!canAdd}
                        >
                          -
                        </button>
                        <button
                          onClick={addRow}
                          className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                          disabled={!canAdd}
                        >
                          +
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* BUTTON SECTION - exactly like UserAdd (no checkbox, so justify-end) */}
        <div className="bg-white rounded-2xl shadow p-4 flex justify-end border-t">
          <button
            onClick={submit}
            disabled={loading || !canAdd}
            className={`px-8 py-2.5 rounded-lg font-medium shadow transition
              ${loading || !canAdd
                ? "bg-blue-400 cursor-not-allowed text-white"
                : "bg-blue-600 hover:bg-blue-700 hover:shadow-md text-white"
              }`}
          >
            {loading ? "Creating Client..." : "Create Client"}
          </button>
        </div>

      </div>


</div>
  );
  
}

export default ClientAdd;