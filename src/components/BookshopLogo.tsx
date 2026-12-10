import { publicPath } from '../lib/site-url'

export function BookshopLogo() {
  return <span className="bookshop-logo" aria-hidden="true">
    <img className="bookshop-logo-light" src={publicPath('/assets/logo-light-extended.svg')} alt="" width="1120" height="380" />
    <img className="bookshop-logo-dark" src={publicPath('/assets/logo-dark-extended.svg')} alt="" width="1120" height="380" />
  </span>
}
