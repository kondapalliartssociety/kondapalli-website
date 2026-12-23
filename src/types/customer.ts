export type CustomerProfile = {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  profileComplete: boolean;
};

export type CustomerRegistration = {
  name: string;
  email: string;
  phoneNumber: string;
  password: string;
};

export type CustomerProfileInput = {
  name: string;
  phoneNumber: string;
};
