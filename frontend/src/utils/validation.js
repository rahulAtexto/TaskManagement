// =============================================
//  Generic Validators
// =============================================
export const required = (value, fieldName) => {
  if (!value || (typeof value === 'string' && !value.trim())) {
    return `${fieldName} is required`;
  }
  return null;
};

export const optional = () => null;

// =============================================
//  User Form Validation
// =============================================
export const validateUserForm = (form, selectedPermissions) => {
  // Name
  if (!form.name?.trim()) return "Full Name is required";

  // Email
  if (!form.email?.trim()) return "Email is required";
  if (!/\S+@\S+\.\S+/.test(form.email)) return "Please enter a valid email";

  // Mobile Number - any format is accepted
  if (!form.mobile_number?.trim()) {
    return "Mobile Number is required";
  }
  if (form.mobile_number.trim().length > 20) {
    return "Phone number is too long (max 20 characters)";
  }

  // Permissions (for normal users)
  // Engineers must belong to a Tionix member
  if (form.user_type === "engineer" && !form.manager_id && localStorage.getItem("role") === "superadmin") {
    return "Please choose the Tionix member this engineer works under";
  }

  // Password match
  if (form.password && form.password !== form.confirm_password) {
    return "Passwords do not match";
  }

  return null; // Form is valid
};

export const validateCityForm = ({ country, name, state }) => {
  if (!country?.trim()) return "Country is required";
  if (!name?.trim()) return "City name is required";
  // You can add more validations here
  return null;
};