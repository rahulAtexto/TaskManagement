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

  // Mobile Number - International Format
  if (!form.mobile_number?.trim()) {
    return "Mobile Number is required";
  }

  const mobile = form.mobile_number.trim();

  if (!mobile.startsWith('+')) {
    return "Mobile number must start with country code (e.g. +91)";
  }

  const digitsOnly = mobile.replace('+', '').replace(/\s+/g, '');

  if (digitsOnly.length < 8 || digitsOnly.length > 15) {
    return "Mobile number must contain 8 to 15 digits (including country code)";
  }

  if (!/^\+\d{8,15}$/.test(mobile.replace(/\s+/g, ''))) {
    return "Invalid mobile number format. Example: +919876543210";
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