export const loginConstraints = {
  minLength: 3,
  maxLength: 10,
  match: /^[a-zA-Z0-9_-]*$/,
};

export const emailConstraints = {
  minLength: 5,
  maxLength: 200,
  match: /^[\w.+-]+@([\w-]+\.)+[\w-]{2,}$/,
};

export const passwordConstraints = {
  minLength: 6,
  maxLength: 20,
};
