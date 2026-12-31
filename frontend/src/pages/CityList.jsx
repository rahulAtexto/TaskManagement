import { useEffect, useState } from "react";
import axios from "axios";
import Select from "react-select";
import { Country, State, City } from "country-state-city";
import { usePopup } from "../utils/PopupContext"; // ✅ ADDED

function CityList() {
  const [data, setData] = useState([]);
  const [editingCityId, setEditingCityId] = useState(null);
  const [permissions, setPermissions] = useState([]);

  const { showPopup, showConfirm } = usePopup(); // ✅ SAME AS USER

  const [country, setCountry] = useState(null);
  const [state, setState] = useState(null);
  const [city, setCity] = useState(null);

  useEffect(() => {
    loadCities();
    fetchUserPermissions();
  }, []);

  const loadCities = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

    const res = await axios.get("/api/cities", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setData(res.data);
    } catch (error) {
      console.log("API Error:", error);

      if (error.response) {
        if (error.response.status === 403) {
          showPopup("Permission denied", { type: "error" });
        } else if (error.response.status === 401) {
          showPopup("Please login again", { type: "error" });
        }
      }
    }
  };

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
    } catch (error) {
      console.log("Failed to load permissions:", error);
    }
  };

  const canEdit = permissions.includes("city_edit");
  const canDelete = permissions.includes("city_delete");

  // ✅ DELETE WITH CONFIRM POPUP (SAME AS USER)
  const handleDelete = async (id) => {
    if (!canDelete) {
      showPopup("You don't have permission to delete cities", { type: "error" });
      return;
    }

    showConfirm("Are you sure you want to delete this city?", async () => {
      try {
        const token = localStorage.getItem("token");

        await axios.delete(`/api/cities/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setData(data.filter((c) => c.city_id !== id));

        showPopup("City deleted successfully", { type: "success" });

      } catch (error) {
        console.log("Delete Error:", error);
        showPopup("Failed to delete city", { type: "error" });
      }
    });
  };

  const handleEdit = (item) => {
    if (!canEdit) {
      showPopup("You don't have permission to edit cities", { type: "error" });
      return;
    }

    setEditingCityId(item.city_id);

    setCountry({
      label: item.country_name,
      value: item.country_name,
    });

    setState({
      label: item.state_name,
      value: item.state_name,
    });

    setCity({
      label: item.city_name,
      value: item.city_name,
    });
  };

  const updateCity = async () => {
    if (!canEdit) return;

    if (!country || !state || !city) {
      showPopup("Please select country, state and city", { type: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `/api/cities/${editingCityId}`,
        {
          city_name: city.label,
          state_name: state.label,
          country_name: country.label,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setEditingCityId(null);
      loadCities();

      showPopup("City updated successfully", { type: "success" });

    } catch (error) {
      console.log("Update Error:", error);
      showPopup("Failed to update city", { type: "error" });
    }
  };

  return (
<div className="min-h-full p-1 sm:p-4 lg:p-6 relative z-10">
      <div className="max-w-7xl mx-auto space-y-6">

        <div className="bg-gradient-to-r from-blue-600 to-blue-400 text-white rounded-2xl p-4 sm:p-6 shadow">
          <h2 className="text-2xl font-semibold">City List</h2>
          <p className="text-sm opacity-90 mt-1">
            Manage cities and their details
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              <thead className="bg-blue-50">
                <tr>
                  <th className="px-5 py-3 text-left">#</th>
                  <th className="px-5 py-3 text-left">City</th>
                  <th className="px-5 py-3 text-left">State</th>
                  <th className="px-5 py-3 text-left">Country</th>
                  <th className="px-5 py-3 text-center">Action</th>
                </tr>
              </thead>

              <tbody>
                {data.map((c, index) => (
                  <tr key={c.city_id} className="border-t hover:bg-blue-50/40">

                    <td className="px-5 py-3">{index + 1}</td>

                    <td className="px-5 py-3 font-medium">
                      {c.city_name}
                    </td>

                    <td className="px-5 py-3">
                      {c.state_name}
                    </td>

                    <td className="px-5 py-3">
                      {c.country_name}
                    </td>

                    <td className="px-5 py-3">
                      <div className="flex justify-center gap-2">

                        {canEdit && (
                          <button
                            onClick={() => handleEdit(c)}
                            className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => handleDelete(c.city_id)}
                            className="min-w-[70px] px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
                          >
                            Delete
                          </button>
                        )}

                        {!canEdit && !canDelete && (
                          <span className="text-gray-400 text-xs italic">
                            No permission
                          </span>
                        )}

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </div>

      </div>

      {/* MODAL (UNCHANGED) */}
      {editingCityId && (
        <div className="fixed inset-0 p-4 bg-black/40 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4">

            <h2 className="text-xl font-semibold">Edit City</h2>

            <Select
              placeholder="Select Country"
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
              isSearchable
            />

            <Select
              placeholder="Select State"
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
              isSearchable
              isDisabled={!country}
            />

            <Select
              placeholder="Select City"
              options={
                state
                  ? City.getCitiesOfState(country.value, state.value).map((c) => ({
                      label: c.name,
                      value: c.name,
                    }))
                  : []
              }
              value={city}
              onChange={setCity}
              isSearchable
              isDisabled={!state}
            />

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
              <button
                onClick={() => setEditingCityId(null)}
                className="px-4 py-2 bg-gray-300 rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={updateCity}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                disabled={!city}
              >
                Save Changes
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default CityList;