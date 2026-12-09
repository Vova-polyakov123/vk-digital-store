import React, { useEffect, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { AppRoot, SplitLayout, SplitCol, View, Panel, PanelHeader, Group, Header, CardGrid, Card, Div, Button, Tabbar, TabbarItem, Search, Tabs, TabsItem, SimpleCell, Title, Text, Caption, FormItem, Input, Textarea, Snackbar, Avatar, Select, ModalRoot, ModalPage, ModalPageHeader, PanelHeaderClose } from '@vkontakte/vkui';
import { Icon28StorefrontOutline, Icon28ShoppingCartOutline, Icon28SettingsOutline, Icon28HelpCircleOutline, Icon28LikeOutline, Icon24Like, Icon24LikeOutline, Icon24ShareOutline, Icon24DownloadOutline, Icon24CrownOutline, Icon24LockOpenOutline, Icon24DeleteOutline, Icon24CopyOutline, Icon24CameraOutline } from '@vkontakte/icons';

interface Product { id: string; title: string; category: string; badge: string; description: string; coverUrl: string; format: string; price: number; oldPrice?: number; fileUrl: string; }
interface Promo { code: string; discountPercent: number; }
interface Purchase { orderId: string; userId: number; product: Product; paidAmount: number; date: string; }
interface Review { id: string; productId: string; userName: string; text: string; date: string; }
interface StoreState { products: Product[]; promos: Promo[]; purchases: Purchase[]; reviews: Review[]; referrals: Record<string, number>; favorites: string[]; }

const APP_ID = 54953155;
const ADMIN_IDS: number[] = [265845175, 324093528, 749317070];
const CATEGORIES = ['Все', 'Курсы', 'Гайды', 'Чек-листы', 'Пресеты', 'Шаблоны'];
const BADGES = ['БЕЗ БЕЙДЖА', 'ХИТ ПРОДАЖ', 'НОВИНКА', 'VIP ДОСТУП', 'ОГРАНИЧЕНО'];
const goldBtn = { background: 'linear-gradient(135deg, #F5E6AD 0%, #D4AF37 50%, #9E7314 100%)', color: '#0B0D12', fontWeight: 700, border: 'none', boxShadow: '0 4px 16px rgba(212, 175, 55, 0.3)', flexShrink: 0 };
const luxCard = { background: 'linear-gradient(145deg, #1A1E29 0%, #0D1017 100%)', border: '1px solid rgba(212, 175, 55, 0.35)', borderRadius: 16, boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)', overflow: 'hidden' };
export default function App() {
  const [activeTab, setActiveTab] = useState<'store' | 'favorites' | 'purchases' | 'admin' | 'help'>('store');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [db, setDb] = useState<StoreState>(() => {
    try {
      const s = localStorage.getItem('vk_vip_store_v3');
      return s ? JSON.parse(s) : { products: [], promos: [], purchases: [], reviews: [], referrals: {}, favorites: [] };
    } catch { return { products: [], promos: [], purchases: [], reviews: [], referrals: {}, favorites: [] }; }
  });
  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [activePromo, setActivePromo] = useState<Promo | null>(null);
  const [user, setUser] = useState<{ id: number; name: string; photo: string }>({ id: 0, name: 'VIP Гость', photo: '' });
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Курсы');
  const [newBadge, setNewBadge] = useState('ХИТ ПРОДАЖ');
  const [newDesc, setNewDesc] = useState('');
  const [newCover, setNewCover] = useState('');
  const [newFormat, setNewFormat] = useState('PDF');
  const [newPrice, setNewPrice] = useState('990');
  const [newOldPrice, setNewOldPrice] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('20');
  const [reviewText, setReviewText] = useState<Record<string, string>>({});

  const updateStore = (updater: (prev: StoreState) => StoreState) => {
    setDb(prev => {
      const next = updater(prev);
      try { localStorage.setItem('vk_vip_store_v3', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  useEffect(() => {
    bridge.send('VKWebAppGetUserInfo').then(u => setUser({ id: u.id, name: `${u.first_name} ${u.last_name}`, photo: u.photo_100 })).catch(() => {});
  }, []);

  const toggleFav = (id: string) => {
    const isFav = db.favorites.includes(id);
    updateStore(prev => ({ ...prev, favorites: isFav ? prev.favorites.filter(x => x !== id) : [id, ...prev.favorites] }));
    setSnackbar(isFav ? 'Удалено из избранного' : 'Добавлено в избранное');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const s = Math.min(1, 600 / img.width);
        c.width = img.width * s; c.height = img.height * s;
        c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
        setNewCover(c.toDataURL('image/jpeg', 0.72));
        setSnackbar('Обложка загружена!');
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const applyPromo = () => {
    const f = db.promos.find(p => p.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (f) { setActivePromo(f); setSnackbar(`Промокод ${f.code} (-${f.discountPercent}%)`); }
    else setSnackbar('Промокод не найден');
  };

  const getFinalPrice = (price: number) => activePromo ? Math.max(1, Math.round(price * (1 - activePromo.discountPercent / 100))) : price;

  const handleBuy = (product: Product) => {
    const finalAmount = getFinalPrice(product.price);
    const refMatch = window.location.hash.match(/ref=(\d+)/);
    const refId = refMatch ? Number(refMatch[1]) : 0;
    updateStore(prev => {
      const r = { ...prev.referrals };
      if (refId && refId !== user.id) r[String(refId)] = (r[String(refId)] || 0) + 1;
      return { ...prev, referrals: r, purchases: [{ orderId: `ord_${Date.now()}`, userId: user.id, product, paidAmount: finalAmount, date: new Date().toLocaleDateString('ru-RU') }, ...prev.purchases] };
    });
    setSelectedProduct(null);
    setSnackbar(`Оплачено! «${product.title}» в вашем сейфе`);
    setActiveTab('purchases');
  };

  const shareProduct = (item: Product) => {
    const link = `https://vk.com{APP_ID}#ref=${user.id}`;
    bridge.send('VKWebAppShare', { link }).catch(() => { navigator.clipboard?.writeText(link); setSnackbar('Ссылка на товар скопирована!'); });
  };

  const myPurchases = db.purchases.filter(p => p.userId === user.id || user.id === 0);
  const myRefs = db.referrals[String(user.id)] || 0;
  const favProducts = db.products.filter(p => db.favorites.includes(p.id));
  const filtered = db.products.filter(p => (category === 'Все' || p.category === category) && p.title.toLowerCase().includes(search.toLowerCase()));
  const totalRevenue = db.purchases.reduce((sum, p) => sum + (p.paidAmount || p.product.price), 0); const isAdmin = ADMIN_IDS.includes(user.id);
  const renderProductCard = (item: Product) => {
    const isFav = db.favorites.includes(item.id);
    const finalPrice = getFinalPrice(item.price);
    const displayOld = activePromo ? item.price : item.oldPrice;
    const revCount = db.reviews.filter(r => r.productId === item.id).length;
    return (
      <Card key={item.id} style={luxCard}>
        <div style={{ position: 'relative' }}>
          {(item.coverUrl?.startsWith('data:image') || item.coverUrl?.startsWith('http')) && (
            <img src={item.coverUrl} alt="" onClick={() => setSelectedProduct(item)} style={{ width: '100%', maxHeight: 210, objectFit: 'cover', display: 'block', cursor: 'pointer' }} />
          )}
          <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 8 }}>
            <button onClick={() => shareProduct(item)} style={{ background: 'rgba(11,13,18,0.82)', border: '1px solid rgba(212,175,55,0.4)', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F5E6AD', cursor: 'pointer' }}><Icon24ShareOutline width={18} height={18} /></button>
            <button onClick={() => toggleFav(item.id)} style={{ background: 'rgba(11,13,18,0.82)', border: '1px solid rgba(212,175,55,0.4)', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: isFav ? '#D4AF37' : '#FFF', cursor: 'pointer' }}>{isFav ? <Icon24Like width={18} height={18} /> : <Icon24LikeOutline width={18} height={18} />}</button>
          </div>
        </div>
        <Div style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ background: 'rgba(212,175,55,0.15)', color: '#F3E5AB', border: '1px solid rgba(212,175,55,0.4)', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{item.category.toUpperCase()}</span>
              {item.badge && item.badge !== 'БЕЗ БЕЙДЖА' && <span style={{ background: '#D4AF37', color: '#0B0D12', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 800 }}>{item.badge}</span>}
            </div>
            <Caption style={{ color: '#9CA3AF' }}>{item.format}{revCount > 0 ? ` • ★ ${revCount}` : ''}</Caption>
          </div>
          <Title level="2" onClick={() => setSelectedProduct(item)} style={{ marginTop: 10, color: '#FFF', cursor: 'pointer' }}>{item.title}</Title>
          {item.description && <Text style={{ marginTop: 8, color: '#B0B7C3', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-line', lineHeight: 1.45 }}>{item.description}</Text>}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 16, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <div>
              <Caption style={{ color: '#9CA3AF' }}>СТОИМОСТЬ</Caption>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <Title level="2" style={{ color: '#F5E6AD' }}>{finalPrice.toLocaleString('ru-RU')} ₽</Title>
                {displayOld && displayOld > finalPrice && <Caption style={{ textDecoration: 'line-through', color: '#9CA3AF' }}>{displayOld.toLocaleString('ru-RU')} ₽</Caption>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button size="m" mode="secondary" onClick={() => setSelectedProduct(item)}>Подробнее</Button>
              <Button size="m" style={goldBtn} onClick={() => handleBuy(item)}>Купить</Button>
            </div>
          </div>
        </Div>
      </Card>
    );
  };

  const modal = (
    <ModalRoot activeModal={selectedProduct ? 'details' : null} onClose={() => setSelectedProduct(null)}>
      <ModalPage id="details" onClose={() => setSelectedProduct(null)} header={<ModalPageHeader after={<PanelHeaderClose onClick={() => setSelectedProduct(null)} />}>О материале</ModalPageHeader>}>
        {selectedProduct && (
          <Div style={{ background: '#0B0D12', color: '#FFF', paddingBottom: 40 }}>
            {(selectedProduct.coverUrl?.startsWith('data:image') || selectedProduct.coverUrl?.startsWith('http')) && <img src={selectedProduct.coverUrl} alt="" style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 14, marginBottom: 14 }} />}
            <Title level="2" style={{ color: '#F5E6AD' }}>{selectedProduct.title}</Title>
            <Caption style={{ color: '#9CA3AF', marginTop: 4 }}>{selectedProduct.category} • Формат: {selectedProduct.format}</Caption>
            <Text style={{ marginTop: 14, color: '#E5E7EB', whiteSpace: 'pre-line', lineHeight: 1.6 }}>{selectedProduct.description || 'Эксклюзивный цифровой материал.'}</Text>
            <div style={{ marginTop: 18, padding: 14, ...luxCard }}>
              <Caption style={{ color: '#D4AF37', fontWeight: 700, marginBottom: 8 }}>ОТЗЫВЫ ПОКУПАТЕЛЕЙ ({db.reviews.filter(r => r.productId === selectedProduct.id).length})</Caption>
              {db.reviews.filter(r => r.productId === selectedProduct.id).length === 0 ? <Caption style={{ color: '#9CA3AF' }}>Пока нет отзывов. Станьте первым!</Caption> : db.reviews.filter(r => r.productId === selectedProduct.id).map(r => (
                <Text key={r.id} style={{ fontSize: 13, color: '#D1D5DB', marginTop: 6 }}>★ <b>{r.userName}:</b> {r.text}</Text>
              ))}
            </div>
            <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
              <Button size="l" stretched style={goldBtn} before={<Icon24LockOpenOutline />} onClick={() => handleBuy(selectedProduct)}>Купить за {getFinalPrice(selectedProduct.price).toLocaleString('ru-RU')} ₽</Button>
              <Button size="l" mode="secondary" before={<Icon24ShareOutline />} onClick={() => shareProduct(selectedProduct)} />
            </div>
          </Div>
        )}
      </ModalPage>
    </ModalRoot>
  );

  return (
    <AppRoot style={{ background: '#0B0D12', color: '#F4F1EA', minHeight: '100vh' }}>
      <SplitLayout modal={modal}><SplitCol fixedLayout={<Tabbar style={{ background: "#11141D", borderTop: "1px solid rgba(212,175,55,0.25)", paddingBottom: "env(safe-area-inset-bottom)" }}><TabbarItem selected={activeTab === "store"} onClick={() => setActiveTab("store")} label="Витрина"><Icon28StorefrontOutline /></TabbarItem><TabbarItem selected={activeTab === "favorites"} onClick={() => setActiveTab("favorites")} label={favProducts.length ? `Избранное (${favProducts.length})` : "Избранное"}><Icon28LikeOutline /></TabbarItem><TabbarItem selected={activeTab === "purchases"} onClick={() => setActiveTab("purchases")} label="Сейф"><Icon28ShoppingCartOutline /></TabbarItem>{isAdmin && <TabbarItem selected={activeTab === "admin"} onClick={() => setActiveTab("admin")} label="Владелец"><Icon28SettingsOutline /></TabbarItem>}<TabbarItem selected={activeTab === "help"} onClick={() => setActiveTab("help")} label="Правила"><Icon28HelpCircleOutline /></TabbarItem></Tabbar>}><View activePanel={activeTab} style={{ paddingBottom: 100 }}>
        <Panel id="store" style={{ background: "#0B0D12", paddingBottom: 160 }}>
          <PanelHeader>PRIVATE DIGITAL CLUB</PanelHeader>
          <Div><div style={{ ...luxCard, padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}><Avatar size={48} src={user.photo} style={{ border: '2px solid #D4AF37', flexShrink: 0 }} /><div style={{ minWidth: 0 }}><div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#D4AF37', fontSize: 11, fontWeight: 700 }}><Icon24CrownOutline width={16} height={16} /> PRIVATE ACCESS</div><Title level="3" style={{ color: '#FFF', marginTop: 2 }}>{user.name}</Title></div></div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}><Caption style={{ color: '#9CA3AF' }}>В СЕЙФЕ</Caption><Title level="3" style={{ color: '#D4AF37' }}>{myPurchases.length} шт.</Title></div>
            </div>
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><Caption style={{ color: '#9CA3AF' }}>Друзей: <b style={{ color: '#D4AF37' }}>{myRefs}</b></Caption><Button size="s" mode="secondary" before={<Icon24CopyOutline />} onClick={() => { navigator.clipboard?.writeText(`https://vk.com{APP_ID}#ref=${user.id}`); setSnackbar('Реферальная ссылка скопирована!'); }}>Пригласить друга</Button></div>
          </div></Div>
          {db.products.length > 0 && (<Group><Search value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск..." /><div style={{ overflowX: 'auto' }}><Tabs>{CATEGORIES.map(c => <TabsItem key={c} selected={category === c} onClick={() => setCategory(c)}>{c}</TabsItem>)}</Tabs></div><Div style={{ display: 'flex', gap: 8 }}><div style={{ flex: 1 }}><Input value={promoInput} onChange={e => setPromoInput(e.target.value)} placeholder="Промокод" /></div><Button size="m" style={goldBtn} onClick={applyPromo}>OK</Button>{activePromo && <Button size="m" mode="secondary" onClick={() => { setActivePromo(null); setPromoInput(''); }}>Сброс</Button>}</Div></Group>)}
          <Group header={<Header>Витрина ({filtered.length})</Header>}>
            {filtered.length === 0 ? (<Div><div style={{ ...luxCard, padding: 32, textAlign: 'center' }}><Icon24CrownOutline width={36} height={36} style={{ color: '#D4AF37', margin: '0 auto' }} /><Title level="3" style={{ color: '#FFF', marginTop: 12 }}>Витрина пуста</Title><Text style={{ color: '#9CA3AF', marginTop: 6 }}>Добавьте товар во вкладке «Владелец»</Text></div></Div>) : (<CardGrid size="l">{filtered.map(renderProductCard)}</CardGrid>)}
          </Group>
        <Div style={{ height: 140 }} /></Panel>
        <Panel id="favorites" style={{ background: "#0B0D12", paddingBottom: 160 }}>
          <PanelHeader>Избранное</PanelHeader>
          <Group header={<Header>Отложенные материалы ({favProducts.length})</Header>}>
            {favProducts.length === 0 ? <Div><Text style={{ color: '#9CA3AF' }}>Нажмите на сердечко на любом товаре, чтобы сохранить его сюда.</Text></Div> : <CardGrid size="l">{favProducts.map(renderProductCard)}</CardGrid>}
          </Group>
        <Div style={{ height: 140 }} /></Panel>
        <Panel id="purchases" style={{ background: "#0B0D12", paddingBottom: 160 }}>
          <PanelHeader>Личный сейф</PanelHeader>
          <Group header={<Header>Ваши покупки ({myPurchases.length})</Header>}>
            {myPurchases.length === 0 ? <Div><Text style={{ color: '#9CA3AF' }}>Пока нет покупок.</Text></Div> : myPurchases.map(p => (<Div key={p.orderId}><div style={{ ...luxCard, padding: 14 }}>
              <SimpleCell subtitle={`${p.date} • ${p.product.format}`} after={<Button size="m" style={goldBtn} before={<Icon24DownloadOutline />} onClick={() => p.product.fileUrl ? window.open(p.product.fileUrl, '_blank') : setSnackbar('Ссылка не указана')}>Скачать</Button>}><span style={{ color: '#FFF', fontWeight: 600 }}>{p.product.title}</span></SimpleCell>
              <div style={{ marginTop: 10, display: 'flex', gap: 8 }}><div style={{ flex: 1 }}><Input value={reviewText[p.product.id] || ''} onChange={e => setReviewText({ ...reviewText, [p.product.id]: e.target.value })} placeholder="Написать отзыв..." /></div><Button size="m" mode="secondary" onClick={() => { if (!reviewText[p.product.id]?.trim()) return; updateStore(prev => ({ ...prev, reviews: [{ id: Date.now().toString(), productId: p.product.id, userName: user.name, text: reviewText[p.product.id], date: new Date().toLocaleDateString('ru-RU') }, ...prev.reviews] })); setReviewText({ ...reviewText, [p.product.id]: '' }); setSnackbar('Отзыв добавлен!'); }}>Отправить</Button></div>
            </div></Div>))}
          </Group>
        <Div style={{ height: 140 }} /></Panel>
        <Panel id="admin" style={{ background: "#0B0D12", paddingBottom: 160 }}>
          <PanelHeader>Кабинет владельца</PanelHeader>
          <Div><div style={{ ...luxCard, padding: 16, display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}><div><Caption style={{ color: '#9CA3AF' }}>ВЫРУЧКА</Caption><Title level="3" style={{ color: '#D4AF37' }}>{totalRevenue.toLocaleString('ru-RU')} ₽</Title></div><div><Caption style={{ color: '#9CA3AF' }}>ПРОДАЖИ</Caption><Title level="3" style={{ color: '#FFF' }}>{db.purchases.length}</Title></div><div><Caption style={{ color: '#9CA3AF' }}>ТОВАРОВ</Caption><Title level="3" style={{ color: '#FFF' }}>{db.products.length}</Title></div></div></Div>
          <Group header={<Header>Промокоды ({db.promos.length})</Header>}>
            <Div style={{ display: 'flex', gap: 8 }}><div style={{ flex: 1 }}><Input value={promoCode} onChange={e => setPromoCode(e.target.value)} placeholder="Код (VIP20)" /></div><Input type="number" value={promoPercent} onChange={e => setPromoPercent(e.target.value)} style={{ width: 65 }} /><Button size="m" style={goldBtn} onClick={() => { if (!promoCode.trim()) return; updateStore(prev => ({ ...prev, promos: [{ code: promoCode.trim().toUpperCase(), discountPercent: Number(promoPercent) || 10 }, ...prev.promos.filter(c => c.code !== promoCode.trim().toUpperCase())] })); setPromoCode(''); setSnackbar('Промокод создан!'); }}>Создать</Button></Div>
            {db.promos.map(c => <SimpleCell key={c.code} subtitle={`Скидка ${c.discountPercent}%`} after={<Button mode="tertiary" before={<Icon24DeleteOutline />} onClick={() => updateStore(prev => ({ ...prev, promos: prev.promos.filter(x => x.code !== c.code) }))} />}><span style={{ color: '#D4AF37', fontWeight: 700 }}>{c.code}</span></SimpleCell>)}
          </Group>
          <Group header={<Header>Добавить товар</Header>}>
            <FormItem top="Название"><Input value={newTitle} onChange={e => setNewTitle(e.target.value)} /></FormItem>
            <FormItem top="Категория"><Select value={newCat} onChange={e => setNewCat(e.target.value)} options={CATEGORIES.filter(c => c !== 'Все').map(c => ({ label: c, value: c }))} /></FormItem>
            <FormItem top="Бейдж на карточке"><Select value={newBadge} onChange={e => setNewBadge(e.target.value)} options={BADGES.map(b => ({ label: b, value: b }))} /></FormItem>
            <FormItem top="Описание (абзацы через Enter)"><Textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={5} /></FormItem>
            <FormItem top="Обложка"><label style={{ ...goldBtn, padding: '10px 16px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon24CameraOutline /> Загрузить обложку<input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} /></label>{newCover && <img src={newCover} alt="" style={{ width: '100%', maxHeight: 150, objectFit: 'cover', borderRadius: 12, marginTop: 10 }} />}</FormItem>
            <FormItem top="Формат"><Input value={newFormat} onChange={e => setNewFormat(e.target.value)} /></FormItem>
            <FormItem top="Цена со скидкой (₽)"><Input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} /></FormItem>
            <FormItem top="Старая цена до скидки (₽, необязательно)"><Input type="number" value={newOldPrice} onChange={e => setNewOldPrice(e.target.value)} placeholder="Например: 1990" /></FormItem>
            <FormItem top="Ссылка на скачивание"><Input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="https://yandex.ru..." /></FormItem>
            <Div><Button size="l" stretched style={goldBtn} onClick={() => { if (!newTitle.trim()) return; updateStore(prev => ({ ...prev, products: [{ id: Date.now().toString(), title: newTitle, category: newCat, badge: newBadge, description: newDesc, coverUrl: newCover, format: newFormat, price: Number(newPrice) || 100, oldPrice: Number(newOldPrice) || undefined, fileUrl: newUrl }, ...prev.products] })); setNewTitle(''); setNewDesc(''); setNewCover(''); setNewOldPrice(''); setNewUrl(''); setSnackbar('Товар опубликован!'); }}>Опубликовать</Button></Div>
          </Group>
          {db.products.length > 0 && <Group header={<Header>Управление товарами ({db.products.length})</Header>}>{db.products.map(item => <SimpleCell key={item.id} subtitle={`${item.price} ₽ • ${item.category}`} after={<Button mode="secondary" before={<Icon24DeleteOutline />} onClick={() => { updateStore(prev => ({ ...prev, products: prev.products.filter(x => x.id !== item.id) })); setSnackbar('Товар удалён'); }}>Удалить</Button>}><span style={{ color: '#FFF', fontWeight: 600 }}>{item.title}</span></SimpleCell>)}</Group>}
        <Div style={{ height: 140 }} /></Panel>
        <Panel id="help" style={{ background: "#0B0D12", paddingBottom: 160 }}>
          <PanelHeader>Правила и документы</PanelHeader>
          <Group><Div><div style={{ ...luxCard, padding: 18 }}><Title level="3" style={{ color: '#D4AF37' }}>Пользовательское соглашение</Title><Text style={{ marginTop: 8, color: '#D1D5DB', lineHeight: 1.5 }}>Оплата через VK Pay. Доступ открывается автоматически после оплаты во вкладке «Сейф».</Text><Title level="3" style={{ marginTop: 16, color: '#D4AF37' }}>Конфиденциальность</Title><Text style={{ marginTop: 8, color: '#D1D5DB', lineHeight: 1.5 }}>Используется только ID ВКонтакте для привязки покупок.</Text><div style={{ marginTop: 16 }}><Button size="m" style={goldBtn} onClick={() => bridge.send('VKWebAppShare').catch(() => {})}>Поделиться приложением</Button></div></div></Div></Group>
        <Div style={{ height: 140 }} /></Panel>
      </View><Tabbar style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100, background: "#11141D", borderTop: "1px solid rgba(212,175,55,0.25)", paddingBottom: "env(safe-area-inset-bottom)" }}><TabbarItem selected={activeTab === "store"} onClick={() => setActiveTab("store")} label="Витрина"><Icon28StorefrontOutline /></TabbarItem><TabbarItem selected={activeTab === "favorites"} onClick={() => setActiveTab("favorites")} label={favProducts.length ? `Избранное (${favProducts.length})` : "Избранное"}><Icon28LikeOutline /></TabbarItem><TabbarItem selected={activeTab === "purchases"} onClick={() => setActiveTab("purchases")} label="Сейф"><Icon28ShoppingCartOutline /></TabbarItem>{isAdmin && <TabbarItem selected={activeTab === "admin"} onClick={() => setActiveTab("admin")} label="Владелец"><Icon28SettingsOutline /></TabbarItem>}<TabbarItem selected={activeTab === "help"} onClick={() => setActiveTab("help")} label="Правила"><Icon28HelpCircleOutline /></TabbarItem></Tabbar></SplitCol></SplitLayout>
      {snackbar && <Snackbar onClosed={() => setSnackbar(null)}>{snackbar}</Snackbar>}
    </AppRoot>
  );
}
