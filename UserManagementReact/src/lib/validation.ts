import { z } from 'zod'

/**
 * Client-side mirrors of the server's FluentValidation rules
 * (`UserManagement.Application/Validators`). These exist to give instant feedback —
 * the API remains the authority and its ProblemDetails still map onto the form.
 */

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

/** Mirrors `PasswordRules.Password()`. */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Password must not exceed ${PASSWORD_MAX_LENGTH} characters.`)
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must contain at least one digit.')
  .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one non-alphanumeric character.')

export const emailSchema = z
  .string()
  .min(1, 'Email is required.')
  .email('Email must be a valid email address.')
  .max(256, 'Email must not exceed 256 characters.')

export const firstNameSchema = z
  .string()
  .trim()
  .min(1, 'First name is required.')
  .max(100, 'First name must not exceed 100 characters.')

export const lastNameSchema = z
  .string()
  .trim()
  .min(1, 'Last name is required.')
  .max(100, 'Last name must not exceed 100 characters.')

/** Login is deliberately shape-only, matching `LoginRequestValidator`. */
export const loginSchema = z.object({
  email: z.string().min(1, 'Email is required.').max(256),
  password: z.string().min(1, 'Password is required.'),
})

export const registerSchema = z
  .object({
    firstName: firstNameSchema,
    lastName: lastNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export const createUserSchema = z.object({
  firstName: firstNameSchema,
  lastName: lastNameSchema,
  email: emailSchema,
  password: passwordSchema,
  roles: z.array(z.string().min(1).max(50)).min(1, 'Select at least one role.'),
})

export const updateUserSchema = z.object({
  firstName: firstNameSchema,
  lastName: lastNameSchema,
  email: emailSchema,
})

export const updateProfileSchema = z.object({
  firstName: firstNameSchema,
  lastName: lastNameSchema,
})

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
export type CreateUserFormValues = z.infer<typeof createUserSchema>
export type UpdateUserFormValues = z.infer<typeof updateUserSchema>
export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>
