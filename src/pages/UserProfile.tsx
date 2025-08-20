import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from 'react-query'
import { 
  User, 
  Mail, 
  Lock, 
  Save, 
  Upload,
  CreditCard,
  Bell,
  Shield,
  LogOut,
  Eye,
  EyeOff
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'

interface ProfileForm {
  name: string
  email: string
}

interface PasswordForm {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export default function UserProfile() {
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'subscription' | 'notifications'>('profile')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const { user, updateUser, logout } = useAuth()

  // Profile form
  const profileForm = useForm<ProfileForm>({
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
    }
  })

  // Password form
  const passwordForm = useForm<PasswordForm>()

  // Update profile mutation
  const updateProfileMutation = useMutation(authAPI.updateProfile, {
    onSuccess: (response) => {
      updateUser(response.data.user)
      toast.success('Profile updated successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update profile')
    },
  })

  // Change password mutation
  const changePasswordMutation = useMutation(
    ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      authAPI.changePassword(currentPassword, newPassword),
    {
      onSuccess: () => {
        passwordForm.reset()
        toast.success('Password changed successfully!')
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to change password')
      },
    }
  )

  const onProfileSubmit = (data: ProfileForm) => {
    updateProfileMutation.mutate(data)
  }

  const onPasswordSubmit = (data: PasswordForm) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    changePasswordMutation.mutate({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    })
  }

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      logout()
    }
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'password', label: 'Password', icon: Lock },
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">User Profile</h2>
            <p className="text-secondary-600">
              Manage your account settings, subscription, and preferences.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="btn-secondary text-red-600 hover:bg-red-50 flex items-center"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log Out
          </button>
        </div>

        {/* Profile Header */}
        <div className="flex items-center space-x-4 p-4 bg-secondary-50 rounded-lg">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
            {user?.avatar ? (
              <img 
                src={user.avatar} 
                alt="Profile" 
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <User className="w-8 h-8 text-primary-600" />
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-secondary-900">{user?.name}</h3>
            <p className="text-secondary-600">{user?.email}</p>
            <div className="flex items-center space-x-4 mt-2">
              <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                <div className="w-2 h-2 bg-green-400 rounded-full mr-1"></div>
                Active
              </span>
              <span className="text-sm text-secondary-500">
                Member since {new Date().getFullYear()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-secondary-200 mb-6">
          <nav className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center px-1 py-4 border-b-2 font-medium text-sm transition-colors duration-200 ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-secondary-500 hover:text-secondary-700 hover:border-secondary-300'
                  }`}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-secondary-900 mb-4">Personal Information</h3>
              
              <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Full Name
                    </label>
                    <input
                      {...profileForm.register('name', { required: 'Name is required' })}
                      type="text"
                      className="input-field"
                    />
                    {profileForm.formState.errors.name && (
                      <p className="mt-1 text-sm text-red-600">
                        {profileForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Email Address
                    </label>
                    <input
                      {...profileForm.register('email', { 
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address'
                        }
                      })}
                      type="email"
                      className="input-field"
                    />
                    {profileForm.formState.errors.email && (
                      <p className="mt-1 text-sm text-red-600">
                        {profileForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Profile Picture
                  </label>
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-secondary-100 rounded-full flex items-center justify-center">
                      {user?.avatar ? (
                        <img 
                          src={user.avatar} 
                          alt="Profile" 
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-secondary-400" />
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn-secondary flex items-center"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload New Picture
                    </button>
                    <span className="text-sm text-secondary-500">
                      JPG, PNG up to 5MB
                    </span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={updateProfileMutation.isLoading}
                    className="btn-primary flex items-center"
                  >
                    {updateProfileMutation.isLoading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Password Tab */}
        {activeTab === 'password' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-secondary-900 mb-4">Change Password</h3>
              
              <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      {...passwordForm.register('currentPassword', { required: 'Current password is required' })}
                      type={showCurrentPassword ? 'text' : 'password'}
                      className="input-field pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      {showCurrentPassword ? (
                        <EyeOff className="h-4 w-4 text-secondary-400" />
                      ) : (
                        <Eye className="h-4 w-4 text-secondary-400" />
                      )}
                    </button>
                  </div>
                  {passwordForm.formState.errors.currentPassword && (
                    <p className="mt-1 text-sm text-red-600">
                      {passwordForm.formState.errors.currentPassword.message}
                    </p>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        {...passwordForm.register('newPassword', { 
                          required: 'New password is required',
                          minLength: {
                            value: 8,
                            message: 'Password must be at least 8 characters'
                          }
                        })}
                        type={showNewPassword ? 'text' : 'password'}
                        className="input-field pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4 text-secondary-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-secondary-400" />
                        )}
                      </button>
                    </div>
                    {passwordForm.formState.errors.newPassword && (
                      <p className="mt-1 text-sm text-red-600">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        {...passwordForm.register('confirmPassword', { required: 'Please confirm your password' })}
                        type={showConfirmPassword ? 'text' : 'password'}
                        className="input-field pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4 text-secondary-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-secondary-400" />
                        )}
                      </button>
                    </div>
                    {passwordForm.formState.errors.confirmPassword && (
                      <p className="mt-1 text-sm text-red-600">
                        {passwordForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-secondary-50 p-4 rounded-lg">
                  <h4 className="text-sm font-medium text-secondary-900 mb-2">Password Requirements:</h4>
                  <ul className="text-sm text-secondary-600 space-y-1">
                    <li>• At least 8 characters long</li>
                    <li>• Include uppercase and lowercase letters</li>
                    <li>• Include at least one number</li>
                    <li>• Include at least one special character</li>
                  </ul>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={changePasswordMutation.isLoading}
                    className="btn-primary flex items-center"
                  >
                    {changePasswordMutation.isLoading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    ) : (
                      <Lock className="w-4 h-4 mr-2" />
                    )}
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Subscription Tab */}
        {activeTab === 'subscription' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-secondary-900 mb-4">Subscription Details</h3>
              
              <div className="bg-gradient-to-r from-primary-50 to-primary-100 p-6 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-xl font-semibold text-primary-900">Pro Plan</h4>
                    <p className="text-primary-700">Everything you need for your business</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary-900">$29</div>
                    <div className="text-sm text-primary-700">per month</div>
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <div className="flex items-center text-primary-800">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                      Unlimited conversations
                    </div>
                    <div className="flex items-center text-primary-800">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                      Advanced RAG features
                    </div>
                    <div className="flex items-center text-primary-800">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                      Custom branding
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center text-primary-800">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                      Priority support
                    </div>
                    <div className="flex items-center text-primary-800">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                      Analytics & insights
                    </div>
                    <div className="flex items-center text-primary-800">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                      API access
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-secondary-900 mb-3">Billing Information</h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-secondary-600">Next billing date:</span>
                      <span className="text-secondary-900">January 15, 2024</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-600">Payment method:</span>
                      <span className="text-secondary-900">•••• •••• •••• 4242</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-600">Billing email:</span>
                      <span className="text-secondary-900">{user?.email}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-secondary-900 mb-3">Usage This Month</h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-secondary-600">Conversations:</span>
                      <span className="text-secondary-900">1,247 / Unlimited</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-600">Documents processed:</span>
                      <span className="text-secondary-900">23 / Unlimited</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-600">API calls:</span>
                      <span className="text-secondary-900">5,432 / Unlimited</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex space-x-4">
                <button className="btn-secondary">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Update Payment Method
                </button>
                <button className="btn-secondary">
                  Download Invoice
                </button>
                <button className="btn-secondary text-red-600 hover:bg-red-50">
                  Cancel Subscription
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-secondary-900 mb-4">Notification Preferences</h3>
              
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium text-secondary-900 mb-3">Email Notifications</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-secondary-900">New conversations</div>
                        <div className="text-sm text-secondary-600">Get notified when someone starts a new chat</div>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-secondary-900">Weekly reports</div>
                        <div className="text-sm text-secondary-600">Summary of your bot's performance</div>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-secondary-900">System updates</div>
                        <div className="text-sm text-secondary-600">Important updates and maintenance notices</div>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-secondary-900">Marketing emails</div>
                        <div className="text-sm text-secondary-600">Tips, tricks, and product updates</div>
                      </div>
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-secondary-900 mb-3">Security Alerts</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-secondary-900">Login alerts</div>
                        <div className="text-sm text-secondary-600">Get notified of new login attempts</div>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-secondary-900">Unusual activity</div>
                        <div className="text-sm text-secondary-600">Alerts for suspicious account activity</div>
                      </div>
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 text-primary-600 bg-secondary-100 border-secondary-300 rounded focus:ring-primary-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button className="btn-primary flex items-center">
                    <Save className="w-4 h-4 mr-2" />
                    Save Preferences
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}