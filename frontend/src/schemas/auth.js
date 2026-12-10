import { z } from "zod";

const email = z.string().trim().min(1, "Email is required.").email("Please enter a valid email address.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z
  .object({
    role: z.enum(["SEEKER", "RECRUITER"], { message: "Please choose how you will use HireHub." }),
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100, "Name must be at most 100 characters."),
    email,
    password: z.string().min(8, "Password must be at least 8 characters.").max(72, "Password must be at most 72 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });