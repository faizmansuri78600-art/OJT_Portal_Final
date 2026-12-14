// Join class names, skipping empty values: cn("card", isActive && "card-hover")
export const cn = (...parts) => parts.filter(Boolean).join(" ");
