import { useEffect, useState } from "react";
import Select from "react-select";
import { Country, State, City } from "country-state-city";
import axios from "axios";

import { usePopup } from "../utils/PopupContext";
import { handleApiError } from "../utils/apiHandler";
import { validateCityForm } from "../utils/validation";
import { useNavigate } from "react-router-dom";

function AddCity() {

  const { showPopup } = usePopup();
  const navigate = useNavigate();

  const [country, setCountry] = useState(null);
  const [state, setState] = useState(null);
  const [city, setCity] = useState(null);

  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchUserPermissions();
  }, []);

  // Fetch current user's permissions
  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setPermissions(res.data.permissions || []);
    } catch (err) {
      console.error("Failed to load permissions:", err);
    }
  };

  const canAdd = permissions.includes("city_add");

  const submit = async () => {
    setError("");

    if (!canAdd) {
      setError("You don't have permission to add cities.");
      return;
    }

    // ✅ Central validation (only country required)
    const validationError = validateCityForm({ country });

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("No authentication token found.");
        return;
      }

      await axios.post(
        "/api/cities",
        {
          city_name: city ? city.label.trim() : null,
          state_name: state ? state.label.trim() : null,
          country_name: country.label.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // ✅ Global popup
      showPopup("City added successfully", "success");

      // Reset form
      setCountry(null);
      setState(null);
      setCity(null);

      // Redirect
      navigate("/city-list");

    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  // Custom styles for react-select
  const selectStyles = {
    control: (base) => ({
      ...base,
      borderColor: "#d1d5db",
      borderRadius: "0.5rem",
      padding: "1px 2px",
      fontSize: "0.875rem",
      minHeight: "38px",
      boxShadow: "none",
      "&:hover": {
        borderColor: "#9ca3af",
      },
    }),
    menu: (base) => ({
      ...base,
      borderRadius: "0.5rem",
      fontSize: "0.875rem",
      zIndex: 10,
    }),
    option: (base, state) => ({
      ...base,
      fontSize: "0.875rem",
      backgroundColor: state.isSelected
        ? "#4f46e5"
        : state.isFocused
        ? "#eef2ff"
        : "white",
      color: state.isSelected ? "white" : "#111827",
    }),
    placeholder: (base) => ({
      ...base,
      color: "#9ca3af",
    }),
    singleValue: (base) => ({
      ...base,
      color: "#111827",
    }),
  };

 return (
  <div className="bg-gray-200 min-h-full p-1 sm:p-4 lg:p-6">
    <div className="max-w-4xl mx-auto space-y-6">

      {/* HEADER */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
        <h2 className="text-2xl font-semibold">Add City</h2>
        <p className="text-sm opacity-90 mt-1">
          Fill required details to create a new city
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* NO PERMISSION */}
      {!canAdd && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl text-sm text-center">
          You don't have permission to add new cities.
        </div>
      )}

      {/* FORM */}
      <div className="bg-white rounded-2xl shadow p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* Country */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-600">
              Country <span className="text-red-500">*</span>
            </label>
            <Select
              styles={selectStyles}
              options={Country.getAllCountries().map((c) => ({
                label: c.name,
                value: c.isoCode,
              }))}
              value={country}
              onChange={(val) => {
                setCountry(val);
                setState(null);
                setCity(null);
              }}
              placeholder="Select country"
              isSearchable
              isDisabled={!canAdd}
            />
          </div>

          {/* State */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-600">
              State
            </label>
            <Select
              styles={selectStyles}
              options={
                country
                  ? State.getStatesOfCountry(country.value).map((s) => ({
                      label: s.name,
                      value: s.isoCode,
                    }))
                  : []
              }
              value={state}
              onChange={(val) => {
                setState(val);
                setCity(null);
              }}
              placeholder="Select state"
              isSearchable
              isDisabled={!country || !canAdd}
            />
          </div>

          {/* City */}
          <div className="space-y-1 md:col-span-2">
            <label className="text-sm font-medium text-gray-600">
              City
            </label>
            <Select
              styles={selectStyles}
              options={
                state && country
                  ? City.getCitiesOfState(country.value, state.value).map((c) => ({
                      label: c.name,
                      value: c.name,
                    }))
                  : []
              }
              value={city}
              onChange={setCity}
              placeholder="Select city"
              isSearchable
              isDisabled={!state || !canAdd}
            />
          </div>

        </div>
      </div>

      {/* BUTTON (EXACT SAME AS OTHER FORMS) */}
      <div className="bg-white rounded-2xl shadow p-4 flex justify-end items-center border-t">
        <button
          onClick={submit}
          disabled={loading || !canAdd}
          className={`px-8 py-2.5 rounded-lg font-medium shadow transition
            ${
              loading || !canAdd
                ? "bg-blue-400 cursor-not-allowed text-white"
                : "bg-blue-600 hover:bg-blue-700 hover:shadow-md text-white"
            }`}
        >
          {loading ? "Adding..." : "Add City"}
        </button>
      </div>

    </div>
  </div>
);
}

export default AddCity;