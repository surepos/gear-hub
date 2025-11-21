'use client';
import { SidebarDashboard } from '@/components/UI/Dashboard';
import DropDownInput from '@/components/UI/DropDownInput';
import InputField from '@/components/UI/InputField';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signUp } from '@/actions/auth';

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState('student');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const handleSubmit = async () => {
    const newErrors: { [key: string]: string } = {};
    if (!email.trim()) newErrors.email = 'Email is required';
    if (!password.trim()) newErrors.password = 'Password is required';
    if (!confirmPassword.trim())
      newErrors.confirmPassword = 'Confirm password is required';
    if (password !== confirmPassword)
      newErrors.confirmPassword = 'Passwords do not match';
    if (!firstName.trim()) newErrors.firstName = 'First name is required';
    if (!lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!role.trim()) newErrors.role = 'Role is required';

    if (Object.keys(newErrors).length === 0) {
      setErrors({});



      const { status } = await signUp({
        email,
        password,
        firstName,
        lastName,
        role,
      });
      if (status === 'User created successfully') {
        console.log('User created successfully, redirecting to login');
        router.push('/login');
      } else {
        setErrors({
          email: status,
        });
      }
    } else {
      setErrors(newErrors);
    }
  };

  return (
    <SidebarDashboard>
      <div className="w-full flex justify-center items-center min-h-[calc(100vh-120px)]">
        <div className="w-96 lg:w-[560px] flex flex-col items-center justify-center gap-5">
          <div className="w-full flex flex-col items-start justify-start gap-2.5">
            <p className="font-semibold text-2xl tracking-[0.5%] leading-[26px] text-black self-center">
              Create Account
            </p>
          </div>

          <div className="w-full flex flex-col items-start justify-start gap-1.5">
            <div className="font-normal text-sm tracking-[0.5%] leading-[16px] text-black">
              Create Username
            </div>
            <InputField
              placeholder="email@domain.com"
              value={email}
              onValueChange={setEmail}
              className={errors.email ? 'border-red-500' : ''}
              onFocus={() => {
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: '' }));
                }
              }}
            />
            {errors.email && (
              <div className="text-red-500 text-xs font-medium">
                {errors.email}
              </div>
            )}
          </div>

          <div className="w-full flex flex-col items-start justify-start gap-1.5">
            <div className="font-normal text-sm tracking-[0.5%] leading-[16px] text-black">
              Create Password
            </div>
            <InputField
              placeholder="Password"
              value={password}
              onValueChange={setPassword}
              type="password"
              className={
                errors.password
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : ''
              }
              onFocus={() => {
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
            />
            {errors.password && (
              <div className="text-red-500 text-xs font-medium">
                {errors.password}
              </div>
            )}
            <InputField
              placeholder="Confirm Password"
              value={confirmPassword}
              onValueChange={setConfirmPassword}
              type="password"
              className={
                errors.confirmPassword
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : ''
              }
              onFocus={() => {
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
            />
            {errors.confirmPassword && (
              <div className="text-red-500 text-xs font-medium">
                {errors.confirmPassword}
              </div>
            )}
          </div>

          <div className="w-full flex flex-col items-start justify-start gap-1.5">
            <div className="font-normal text-sm tracking-[0.5%] leading-[16px] text-black">
              First Name
            </div>
            <InputField
              placeholder="John"
              value={firstName}
              onValueChange={setFirstName}
              className={
                errors.firstName
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : ''
              }
              onFocus={() => {
                if (errors.firstName) {
                  setErrors((prev) => ({ ...prev, firstName: '' }));
                }
              }}
            />
            {errors.firstName && (
              <div className="text-red-500 text-xs font-medium">
                {errors.firstName}
              </div>
            )}
            <div className="font-normal text-sm tracking-[0.5%] leading-[16px] text-black">
              Last Name
            </div>
            <InputField
              placeholder="Doe"
              value={lastName}
              onValueChange={setLastName}
              className={
                errors.lastName
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : ''
              }
              onFocus={() => {
                if (errors.lastName) {
                  setErrors((prev) => ({ ...prev, lastName: '' }));
                }
              }}
            />
            {errors.lastName && (
              <div className="text-red-500 text-xs font-medium">
                {errors.lastName}
              </div>
            )}
          </div>

          <div className="w-full flex flex-col items-start justify-start gap-1.5">
            <div className="font-normal text-sm tracking-[0.5%] leading-[16px] text-black">
              Role
            </div>
            <DropDownInput
              options={[
                { value: 'student', label: 'Student' },
                { value: 'teacher', label: 'Teacher' },
                { value: 'admin', label: 'Admin' },
              ]}
              value={role}
              onChange={(newRole) => {
                setRole(newRole);
              }}
            />
          </div>

          <div className="w-full flex items-center justify-center gap-2.5">
            <div className="py-2.5 px-3 tracking-[0.5%] leading-[16px] rounded-lg font-medium text-sm cursor-pointer w-24 text-center text-black bg-white transition-transform duration-200 hover:scale-104 border border-neutral-200">
              Cancel
            </div>
            <div
              onClick={async () => {
                await handleSubmit();
              }}
              className="py-2.5 px-3 tracking-[0.5%] leading-[16px] rounded-lg font-medium text-sm cursor-pointer w-24 text-center text-white bg-black transition-transform duration-200 hover:scale-104">
              Sign Up
            </div>
          </div>
        </div>
      </div>
    </SidebarDashboard>
  );
}
