import ConfirmDialog from './ConfirmDialog'
import { LogOut } from './icons'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'

// Hộp thoại xác nhận đăng xuất — dùng chung cho mọi nơi có nút đăng xuất.
export default function LogoutConfirm({ open, onClose }) {
  const { logout } = useAuth()
  const { t } = useI18n()
  return (
    <ConfirmDialog
      open={open}
      title={t('logout.title')}
      description={t('logout.text')}
      confirmLabel={t('common.logout')}
      confirmIcon={LogOut}
      onConfirm={async () => {
        await logout()
        onClose()
      }}
      onCancel={onClose}
    />
  )
}
