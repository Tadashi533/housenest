export function validationMessage(field) {
    const label = field.getAttribute("aria-label") || field.labels?.[0]?.querySelector(".field-label")?.textContent?.trim() || field.name?.replaceAll("_", " ") || "This field";
    const validity = field.validity;
    if (field.required && field.type === "checkbox" && !field.checked)
        return "Please accept the acknowledgement before continuing.";
    if (validity.valueMissing || (field.required && typeof field.value === "string" && !field.value.trim()))
        return `${label} is required.`;
    if (validity.typeMismatch && field.type === "email")
        return "Please enter a valid email address.";
    const value = field.type === "password" ? field.value : field.value?.trim();
    if (field.minLength > 0 && value && value.length < field.minLength)
        return `${label} must contain at least ${field.minLength} characters.`;
    if (field.maxLength > 0 && field.value.length > field.maxLength)
        return `${label} must contain no more than ${field.maxLength} characters.`;
    if (validity.rangeUnderflow)
        return `${label} must be at least ${field.min}.`;
    if (validity.rangeOverflow)
        return `${label} must be no more than ${field.max}.`;
    return validity.valid ? "" : (field.validationMessage || `Please check ${label.toLowerCase()}.`);
}
