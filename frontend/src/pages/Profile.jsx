
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Profile() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // FETCH PROFILE
  const fetchProfile = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:8000/api/auth/me",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load profile.");
      }

      setProfile(result.user);

      setProfileForm({
        name: result.user.name || "",
        email: result.user.email || "",
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    fetchProfile();
  }, []);

  // PROFILE INPUT
  const handleProfileChange = (e) => {
    setProfileForm({
      ...profileForm,
      [e.target.name]: e.target.value,
    });
  };

  // UPDATE PROFILE
  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await fetch(
        "http://localhost:8000/api/auth/me",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(profileForm),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Profile update failed.");
      }

      setProfile(result.user);

      setProfileForm({
        name: result.user.name,
        email: result.user.email,
      });

      const storedUser = JSON.parse(
        localStorage.getItem("user") || "{}"
      );

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...storedUser,
          name: result.user.name,
          email: result.user.email,
        })
      );

      setMessage("Profile updated successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // PASSWORD INPUT
  const handlePasswordChange = (e) => {
    setPasswordForm({
      ...passwordForm,
      [e.target.name]: e.target.value,
    });
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (
      passwordForm.newPassword !==
      passwordForm.confirmPassword
    ) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setChangingPassword(true);

      const response = await fetch(
        "http://localhost:8000/api/auth/change-password",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Password change failed.");
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      alert("Password changed successfully. Please log in again.");

      navigate("/login", { replace: true });

    } catch (err) {
      setError(err.message);
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-loading">
        <h2>Loading your profile...</h2>
      </div>
    );
  }

  return (
    <div className="profile-page">

      <div className="profile-header">
        <h1>My Profile</h1>
        <p>Manage your TravelGenie account information.</p>
      </div>

      {message && (
        <div className="profile-success">{message}</div>
      )}

      {error && (
        <div className="profile-error">{error}</div>
      )}

      {/* SINGLE PROFILE CARD */}

      <div className="profile-container">

        <section className="profile-card">

          {/* USER DETAILS */}

          <div className="profile-card-heading">

            <div className="profile-avatar">
              {profile.name?.charAt(0).toUpperCase()}
            </div>

            <div>
              <h2>{profile.name}</h2>
              <p>{profile.email}</p>
            </div>

          </div>

          <hr />

          {/* PERSONAL INFORMATION */}

          <h3>Personal Information</h3>

          <form onSubmit={handleUpdateProfile}>

            <div className="profile-form-group">
              <label>Full Name</label>

              <input
                type="text"
                name="name"
                value={profileForm.name}
                onChange={handleProfileChange}
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="profile-form-group">
              <label>Email Address</label>

              <input
                type="email"
                name="email"
                value={profileForm.email}
                onChange={handleProfileChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <button
              type="submit"
              className="profile-save-btn"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

          </form>

          {/* CHANGE PASSWORD TOGGLE */}

          <div className="password-section">

            <button
              type="button"
              className="password-toggle"
              onClick={() => {
                setShowPasswordForm(!showPasswordForm);
                setError("");
                setMessage("");
              }}
              aria-expanded={showPasswordForm}
            >
              <span>
                <strong>Change Password</strong>
                <small>Update your account password</small>
              </span>

              <span className="password-arrow">
                {showPasswordForm ? "▲" : "▼"}
              </span>
            </button>

            {/* EXPANDABLE PASSWORD FORM */}

            {showPasswordForm && (
              <form
                className="password-form"
                onSubmit={handleChangePassword}
              >

                <div className="profile-form-group">
                  <label>Current Password</label>

                  <input
                    type="password"
                    name="currentPassword"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    placeholder="Enter current password"
                    required
                  />
                </div>

                <div className="profile-form-group">
                  <label>New Password</label>

                  <input
                    type="password"
                    name="newPassword"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    placeholder="Enter new password"
                    minLength="6"
                    required
                  />
                </div>

                <div className="profile-form-group">
                  <label>Confirm New Password</label>

                  <input
                    type="password"
                    name="confirmPassword"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    placeholder="Confirm new password"
                    minLength="6"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="profile-password-btn"
                  disabled={changingPassword}
                >
                  {changingPassword
                    ? "Updating..."
                    : "Update Password"}
                </button>

              </form>
            )}

          </div>

        </section>

      </div>

    </div>
  );
}

export default Profile;
