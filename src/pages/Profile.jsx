import { useCallback, useRef, useState } from "react";

import {
  Camera,
  UserRound,
  GraduationCap,
  Church,
  ShieldCheck,
  LockKeyhole,
  ChevronRight,
  Eye,
  EyeOff,
} from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";
import Modal from "../components/Modal.jsx";

export default function Profile() {
  const fileInputRef = useRef(null);

  const [profileImage, setProfileImage] = useState(null);
  const [phone, setPhone] = useState("+265 999 000 000");
  const [newPhone, setNewPhone] = useState(phone);

  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const closePhoneModal = useCallback(() => setIsPhoneModalOpen(false), []);
  const closePasswordModal = useCallback(() => setIsPasswordModalOpen(false), []);

  const [showPassword, setShowPassword] = useState(false);

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const member = {
    name: "Lucas Aaron",
    email: "lucas@example.com",
    studentId: "MUST/2024/001",
    programme: "Computer Science",
    year: "Third Year",
    department: "Computing and Information Technology",
    cell: "Campus Cell",
    ministry: "Media Ministry",
    status: "Active Member",
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("Image must be smaller than 5MB.");
        return;
      }

      const imageUrl = URL.createObjectURL(file);
      setProfileImage(imageUrl);
    }
  };

  const handlePhoneUpdate = () => {
    if (!newPhone.trim()) {
      alert("Please enter a phone number.");
      return;
    }

    setPhone(newPhone);
    setIsPhoneModalOpen(false);
  };

  const handlePasswordUpdate = () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      alert("Please complete all password fields.");
      return;
    }

    if (passwords.new !== passwords.confirm) {
      alert("New passwords do not match.");
      return;
    }

    if (passwords.new.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    alert("Password update will be connected to the backend.");
    setPasswords({ current: "", new: "", confirm: "" });
    setIsPasswordModalOpen(false);
  };

  const informationSections = [
    {
      title: "Personal Information",
      icon: UserRound,
      fields: [
        { label: "Full Name", value: member.name },
        { label: "Email Address", value: member.email },
        { label: "Student ID", value: member.studentId },
        { label: "Phone Number", value: phone, editable: true },
      ],
    },
    {
      title: "Academic Information",
      icon: GraduationCap,
      fields: [
        { label: "Programme", value: member.programme },
        { label: "Department", value: member.department },
        { label: "Year of Study", value: member.year },
      ],
    },
    {
      title: "Church Information",
      icon: Church,
      fields: [
        { label: "Cell Group", value: member.cell },
        { label: "Ministry", value: member.ministry },
        { label: "Membership Status", value: member.status },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-gray-900">
      <Header />

      <main className="mx-auto max-w-3xl px-4 pb-32 pt-6 md:px-8">
        {/* Page Heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your account and personal information.
          </p>
        </div>

        {/* Profile Header */}
        <Card className="mb-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-gray-100">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound size={42} className="text-gray-400" />
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-gray-900 text-white"
              >
                <Camera size={15} />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </div>

            <h2 className="mt-4 text-lg font-bold">
              {member.name}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {member.programme}
            </p>

            <span className="mt-3 rounded-full bg-green-50 px-4 py-1.5 text-xs font-semibold text-green-700">
              {member.status}
            </span>
          </div>
        </Card>

        {/* Information Sections */}
        <div className="space-y-5">
          {informationSections.map((section) => {
            const Icon = section.icon;

            return (
              <Card key={section.title}>
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
                    <Icon size={20} className="text-gray-600" />
                  </div>

                  <h3 className="font-semibold">
                    {section.title}
                  </h3>
                </div>

                <div className="space-y-4">
                  {section.fields.map((field, index) => (
                    <div
                      key={field.label}
                      className={`flex items-center justify-between gap-3 ${
                        index !== section.fields.length - 1
                          ? "border-b-2 border-gray-100 pb-4"
                          : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-gray-400">
                          {field.label}
                        </p>

                        <p className="mt-1 break-words text-sm font-medium text-gray-800">
                          {field.value}
                        </p>
                      </div>

                      {field.editable && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewPhone(phone);
                            setIsPhoneModalOpen(true);
                          }}
                          className="shrink-0 text-xs font-semibold text-gray-600 hover:text-black"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Account Security */}
        <section className="mt-6">
          <h2 className="mb-4 px-2 text-lg font-semibold text-gray-600">
            Account Security
          </h2>

          <Card padding="none">
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(true)}
              className="flex w-full items-center justify-between px-5 py-5 text-left transition-colors hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <LockKeyhole size={20} className="text-gray-500" />

                <div>
                  <p className="text-sm font-semibold">
                    Change Password
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Update your account password
                  </p>
                </div>
              </div>

              <ChevronRight size={19} className="text-gray-400" />
            </button>

            <div className="border-t-2 border-gray-100" />

            <div className="flex items-center gap-3 px-5 py-5">
              <ShieldCheck size={20} className="text-gray-500" />

              <div>
                <p className="text-sm font-semibold">
                  Account Protection
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Keep your account credentials private.
                </p>
              </div>
            </div>
          </Card>
        </section>

        <p className="mt-8 text-center text-xs text-gray-400">
          MUST AoG Member Portal
        </p>
      </main>

      <Navibar />

      {/* Phone Number Modal */}
      <Modal
        isOpen={isPhoneModalOpen}
        onClose={closePhoneModal}
        title="Update Phone Number"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="profile-phone" className="mb-2 block text-sm font-medium text-gray-700">
              Phone Number
            </label>

            <input
              id="profile-phone"
              type="tel"
              data-autofocus
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+265..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-gray-400 focus:bg-white focus-visible:ring-2 focus-visible:ring-gray-200"
            />
          </div>

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={handlePhoneUpdate}
          >
            Save Changes
          </Button>
        </div>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={closePasswordModal}
        title="Change Password"
      >
        <div className="space-y-4">
          {[
            { label: "Current Password", key: "current" },
            { label: "New Password", key: "new" },
            { label: "Confirm New Password", key: "confirm" },
          ].map((field) => (
            <div key={field.key}>
              <label htmlFor={`profile-password-${field.key}`} className="mb-2 block text-sm font-medium text-gray-700">
                {field.label}
              </label>

              <div className="relative">
                <input
                  id={`profile-password-${field.key}`}
                  type={showPassword ? "text" : "password"}
                  data-autofocus={field.key === "current" ? "" : undefined}
                  value={passwords[field.key]}
                  onChange={(e) =>
                    setPasswords((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 pr-12 text-sm outline-none transition focus:border-gray-400 focus:bg-white focus-visible:ring-2 focus-visible:ring-gray-200"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>
          ))}

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={handlePasswordUpdate}
          >
            Update Password
          </Button>
        </div>
      </Modal>
    </div>
  );
}