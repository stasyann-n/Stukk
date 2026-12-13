import { migrateAvatar, type CustomAvatar } from '../data/avatar'
import { AvatarArt } from './AvatarPreview'
import Icon from './Icon'

export default function DirectAvatar({ avatar }: { avatar?: CustomAvatar | null }) {
  const config = migrateAvatar(avatar)
  if (config) return <span className="avatar"><AvatarArt avatar={config} compact /></span>
  return <span className="direct-avatar" aria-hidden="true"><Icon name="person" /></span>
}
