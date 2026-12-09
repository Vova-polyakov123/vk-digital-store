import React, { useEffect, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { AppRoot, SplitLayout, SplitCol, View, Panel, PanelHeader, Group, Header, CardGrid, Card, Div, Button, Tabbar, TabbarItem, Search, Tabs, TabsItem, SimpleCell, Title, Text, Caption, FormItem, Input, Textarea, Snackbar, Avatar, Select } from '@vkontakte/vkui';
import { Icon28StorefrontOutline, Icon28ShoppingCartOutline, Icon28SettingsOutline, Icon28HelpCircleOutline, Icon24DownloadOutline, Icon24CrownOutline, Icon24LockOpenOutline, Icon24DeleteOutline, Icon24CopyOutline, Icon24CameraOutline } from '@vkontakte/icons';

interface Product { id: string; title: string; category: string; description: string; coverUrl: string; format: string; price: number; fileUrl: string; }
interface Promo { code: string; discountPercent: number; }
interface Purchase { orderId: string; userId: number; product: Product; paidAmount: number; date: string; token: string; }
interface Review { id: string; productId: string; userName: string; text: string; date: string; }

const CATEGORIES = ['Все', 'Курсы', 'Гайды', 'Чек-листы', 'Пресеты', 'Шаблоны'];
const goldBtn = { background: 'linear-gradient(135deg, #F5E6AD 0%, #D4AF37 50%, #9E7314 100%)', color: '#0B0D12', fontWeight: 700, border: 'none', boxShadow: '0 4px 20px rgba(212, 175, 55, 0.35)', flexShrink: 0 };
const luxCard = { background: 'linear-gradient(145deg, rgba(26, 30, 41, 0.96) 0%, rgba(13, 16, 23, 0.99) 100%)', border: '1px solid rgba(212, 175, 55, 0.35)', borderRadius: 16, boxShadow: '0 10px 30px rgba(0, 0, 0, 0.6)', overflow: 'hidden' };

export default function App() {
  const [activeTab, setActiveTab] = useState<'store' | 'purchases' | 'admin' | 'help'>('store');
  const [db, setDb] = useState<{ products: Product[]; promos: Promo[]; purchases: Purchase[]; reviews: Review[]; referrals: Record<string, number> }>(() => JSON.parse(localStorage.getItem('vk_club_cache') || 'null') || { products: [], promos: [], purchases: [], reviews: [], referrals: {} });
  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [activePromo, setActivePromo] = useState<Promo | null>(null);
  const [user, setUser] = useState<{ id: number; name: string; photo: string }>({ id: 0, name: 'VIP Гость', photo: '' });
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Курсы');
  const [newDesc, setNewDesc] = useState('');
  const [newCover, setNewCover] = useState('');
  const [newFormat, setNewFormat] = useState('PDF');
  const [newPrice, setNewPrice] = useState('990');
  const [newUrl, setNewUrl] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('20');
  const [reviewText, setReviewText] = useState<Record<string, string>>({});
  const syncDb = async (action?: string, payload?: any) => {
    let nextDb = { ...db };
    if (action === 'add_product') nextDb.products = [payload, ...nextDb.products];
    if (action === 'del_product') nextDb.products = nextDb.products.filter(p => p.id !== payload.id);
    if (action === 'add_promo') nextDb.promos = [payload, ...nextDb.promos.filter(c => c.code !== payload.code)];
    if (action === 'del_promo') nextDb.promos = nextDb.promos.filter(c => c.code !== payload.code);
    if (action === 'add_purchase') nextDb.purchases = [payload, ...nextDb.purchases];
    if (action === 'add_review') nextDb.reviews = [payload, ...nextDb.reviews];
    if (action) { setDb(nextDb); localStorage.setItem('vk_club_cache', JSON.stringify(nextDb)); }
    try {
      const r = await fetch('/api/store', action ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, payload }) } : undefined);
      const data = await r.json();
      if (data && Array.isArray(data.products)) { setDb(data); localStorage.setItem('vk_club_cache', JSON.stringify(data)); }
    } catch {}
  };

  useEffect(() => {
    syncDb();
    bridge.send('VKWebAppGetUserInfo').then(u => setUser({ id: u.id, name: `${u.first_name} ${u.last_name}`, photo: u.photo_100 })).catch(() => {});
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 800 / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewCover(canvas.toDataURL('image/jpeg', 0.8));
        setSnackbar('Обложка загружена!');
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const applyPromo = () => {
    const found = db.promos.find(p => p.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (found) { setActivePromo(found); setSnackbar(`Промокод ${found.code} применён (-${found.discountPercent}%)`); }
    else setSnackbar('Промокод не найден');
  };

  const getFinalPrice = (price: number) => activePromo ? Math.max(1, Math.round(price * (1 - activePromo.discountPercent / 100))) : price;

  const handleBuy = async (product: Product) => {
    const finalAmount = getFinalPrice(product.price);
    const refMatch = window.location.hash.match(/ref=(\d+)/);
    const refId = refMatch ? Number(refMatch[1]) : 0;
    try {
      const resp = await fetch('/api/create-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product.id, title: product.title, amount: finalAmount, vkUserId: user.id }) });
      const payData = await resp.json();
      if (payData.mode === 'live') {
        const result: any = await (bridge.send as any)('VKWebAppOpenPayForm', { app_id: Number(import.meta.env.VITE_VK_APP_ID || 0), action: 'pay-to-service', params: { amount: payData.amount, description: payData.description, data: payData.data, merchant_id: payData.merchant_id, sign: payData.sign, version: 2 } });
        if (!(result?.status === true || result?.result?.status === true)) return;
      }
      await syncDb('add_purchase', { orderId: payData.orderId || `ord_${Date.now()}`, userId: user.id, product, paidAmount: finalAmount, date: new Date().toLocaleDateString('ru-RU'), token: `tok_${Date.now()}`, refId });
      setSnackbar(`Оплачено! «${product.title}» в вашем сейфе`);
      setActiveTab('purchases');
    } catch { setSnackbar('Оплата отменена'); }
  };

  const copyRefLink = () => {
    const appId = import.meta.env.VITE_VK_APP_ID || '';
    const link = appId ? `https://vk.com{appId}#ref=${user.id}` : `${window.location.origin}/#ref=${user.id}`;
    navigator.clipboard?.writeText(link);
    setSnackbar('Реферальная ссылка скопирована!');
  };

  const myPurchases = db.purchases.filter(p => p.userId === user.id || user.id === 0);
  const myRefs = db.referrals[String(user.id)] || 0;
  const filtered = db.products.filter(p => (category === 'Все' || p.category === category) && p.title.toLowerCase().includes(search.toLowerCase()));
  const totalRevenue = db.purchases.reduce((sum, p) => sum + (p.paidAmount || p.product.price), 0);
  const adminEnvId = Number(import.meta.env.VITE_ADMIN_VK_ID || 0);
  const isAdmin = !adminEnvId || user.id === adminEnvId || user.id === 0;
  return (
    <AppRoot style={{ background: '#0B0D12', color: '#F4F1EA', minHeight: '100vh' }}>
      <SplitLayout><SplitCol><View activePanel={activeTab}>
        <Panel id="store" style={{ background: '#0B0D12' }}>
          <PanelHeader>PRIVATE DIGITAL CLUB</PanelHeader>
          <Div><div style={{ ...luxCard, padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <Avatar size={48} src={user.photo} style={{ border: '2px solid #D4AF37', flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#D4AF37', fontSize: 11, fontWeight: 700, letterSpacing: 1.2 }}><Icon24CrownOutline width={16} height={16} /> PRIVATE ACCESS</div>
                  <Title level="3" style={{ color: '#FFF', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</Title>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}><Caption style={{ color: '#9CA3AF' }}>В СЕЙФЕ</Caption><Title level="3" style={{ color: '#D4AF37' }}>{myPurchases.length} шт.</Title></div>
            </div>
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Caption style={{ color: '#9CA3AF' }}>Приглашено друзей: <b style={{ color: '#D4AF37' }}>{myRefs}</b></Caption>
              <Button size="s" mode="secondary" before={<Icon24CopyOutline />} onClick={copyRefLink}>Пригласить друга</Button>
            </div>
          </div></Div>

          {db.products.length > 0 && (
            <Group>
              <Search value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск по каталогу..." />
              <div style={{ overflowX: 'auto' }}><Tabs>{CATEGORIES.map(c => <TabsItem key={c} selected={category === c} onClick={() => setCategory(c)}>{c}</TabsItem>)}</Tabs></div>
              <Div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><div style={{ flex: 1 }}><Input value={promoInput} onChange={e => setPromoInput(e.target.value)} placeholder="Введите промокод" /></div><Button size="m" style={goldBtn} onClick={applyPromo}>Применить</Button>{activePromo && <Button size="m" mode="secondary" onClick={() => { setActivePromo(null); setPromoInput(''); }}>Сброс</Button>}</Div>
            </Group>
          )}

          <Group header={<Header>Витрина ({filtered.length})</Header>}>
            {filtered.length === 0 ? (
              <Div><div style={{ ...luxCard, padding: 32, textAlign: 'center' }}><Icon24CrownOutline width={36} height={36} style={{ color: '#D4AF37', margin: '0 auto' }} /><Title level="3" style={{ color: '#FFF', marginTop: 12 }}>Витрина пуста</Title><Text style={{ color: '#9CA3AF', marginTop: 6 }}>Добавьте первый товар во вкладке «Владелец»</Text></div></Div>
            ) : (
              <CardGrid size="l">{filtered.map(item => {
                const itemReviews = db.reviews.filter(r => r.productId === item.id);
                const finalPrice = getFinalPrice(item.price);
                return (
                  <Card key={item.id} style={luxCard}>
                    {(item.coverUrl?.startsWith('data:image') || item.coverUrl?.startsWith('http')) && <img src={item.coverUrl} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }} />}
                    <Div style={{ padding: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><span style={{ background: 'rgba(212,175,55,0.15)', color: '#F3E5AB', border: '1px solid rgba(212,175,55,0.4)', padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{item.category.toUpperCase()}</span><Caption style={{ color: '#9CA3AF' }}>{item.format}</Caption></div>
                      <Title level="2" style={{ marginTop: 12, color: '#FFF', lineHeight: 1.3 }}>{item.title}</Title>
                      {item.description && <Text style={{ marginTop: 12, color: '#D1D5DB', whiteSpace: 'pre-line', lineHeight: 1.55, fontSize: 14 }}>{item.description}</Text>}
                      {itemReviews.length > 0 && <div style={{ marginTop: 14, padding: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 12 }}><Caption style={{ color: '#D4AF37', fontWeight: 700 }}>ОТЗЫВЫ ({itemReviews.length}):</Caption>{itemReviews.slice(0, 3).map(r => <Text key={r.id} style={{ fontSize: 13, color: '#E5E7EB', marginTop: 6 }}>★ <b>{r.userName}:</b> {r.text}</Text>)}</div>}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                        <div><Caption style={{ color: '#9CA3AF' }}>СТОИМОСТЬ</Caption><div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><Title level="2" style={{ color: '#F5E6AD' }}>{finalPrice.toLocaleString('ru-RU')} ₽</Title>{activePromo && <Caption style={{ textDecoration: 'line-through', color: '#9CA3AF' }}>{item.price.toLocaleString('ru-RU')} ₽</Caption>}</div></div>
                        <Button size="l" style={goldBtn} before={<Icon24LockOpenOutline />} onClick={() => handleBuy(item)}>Купить VK Pay</Button>
                      </div>
                    </Div>
                  </Card>
                );
              })}</CardGrid>
            )}
          </Group><div style={{ height: 160 }} />
        </Panel>

        <Panel id="purchases" style={{ background: '#0B0D12' }}>
          <PanelHeader>Личный сейф</PanelHeader>
          <Group header={<Header>Ваши покупки ({myPurchases.length})</Header>}>
            {myPurchases.length === 0 ? <Div><Text style={{ color: '#9CA3AF' }}>У вас пока нет покупок.</Text></Div> : myPurchases.map(p => (
              <Div key={p.orderId}><div style={{ ...luxCard, padding: 14 }}>
                <SimpleCell subtitle={`${p.date} • ${p.product.format}`} after={<Button size="m" style={goldBtn} before={<Icon24DownloadOutline />} onClick={() => p.product.fileUrl ? window.open(`/api/download?token=${p.token}&fileUrl=${encodeURIComponent(p.product.fileUrl)}`, '_blank') : setSnackbar('Ссылка на файл не указана')}>Скачать</Button>}><span style={{ color: '#FFF', fontWeight: 600 }}>{p.product.title}</span></SimpleCell>
                <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center' }}><div style={{ flex: 1 }}><Input value={reviewText[p.product.id] || ''} onChange={e => setReviewText({ ...reviewText, [p.product.id]: e.target.value })} placeholder="Написать отзыв..." /></div><Button size="m" mode="secondary" style={{ flexShrink: 0 }} onClick={async () => { if (!reviewText[p.product.id]?.trim()) return; await syncDb('add_review', { id: Date.now().toString(), productId: p.product.id, userName: user.name, text: reviewText[p.product.id], date: new Date().toLocaleDateString('ru-RU') }); setReviewText({ ...reviewText, [p.product.id]: '' }); setSnackbar('Отзыв опубликован!'); }}>Отправить</Button></div>
              </div></Div>
            ))}
          </Group><div style={{ height: 160 }} />
        </Panel>
        <Panel id="admin" style={{ background: '#0B0D12' }}>
          <PanelHeader>Кабинет владельца</PanelHeader>
          {isAdmin ? (<>
            <Div><div style={{ ...luxCard, padding: 16, display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}><div><Caption style={{ color: '#9CA3AF' }}>ВЫРУЧКА</Caption><Title level="3" style={{ color: '#D4AF37' }}>{totalRevenue.toLocaleString('ru-RU')} ₽</Title></div><div><Caption style={{ color: '#9CA3AF' }}>ПРОДАЖИ</Caption><Title level="3" style={{ color: '#FFF' }}>{db.purchases.length}</Title></div><div><Caption style={{ color: '#9CA3AF' }}>ТОВАРОВ</Caption><Title level="3" style={{ color: '#FFF' }}>{db.products.length}</Title></div></div></Div>
            <Group header={<Header>Добавить товар</Header>}>
              <FormItem top="Название"><Input value={newTitle} onChange={e => setNewTitle(e.target.value)} /></FormItem>
              <FormItem top="Категория"><Select value={newCat} onChange={e => setNewCat(e.target.value)} options={CATEGORIES.filter(c => c !== 'Все').map(c => ({ label: c, value: c }))} /></FormItem>
              <FormItem top="Описание (разделяйте абзацы Enter)"><Textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={5} /></FormItem>
              <FormItem top="Обложка"><label style={{ ...goldBtn, padding: '10px 16px', borderRadius: 10, textAlign: 'center', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon24CameraOutline /> Загрузить обложку с устройства<input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} /></label>{newCover && <img src={newCover} alt="" style={{ width: '100%', maxHeight: 150, objectFit: 'cover', borderRadius: 12, marginTop: 10 }} />}</FormItem>
              <FormItem top="Формат"><Input value={newFormat} onChange={e => setNewFormat(e.target.value)} /></FormItem>
              <FormItem top="Цена (₽)"><Input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} /></FormItem>
              <FormItem top="Ссылка на скачивание"><Input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="https://..." /></FormItem>
              <Div><Button size="l" stretched style={goldBtn} onClick={async () => { if (!newTitle.trim()) return; await syncDb('add_product', { id: Date.now().toString(), title: newTitle, category: newCat, description: newDesc, coverUrl: newCover, format: newFormat, price: Number(newPrice) || 100, fileUrl: newUrl }); setNewTitle(''); setNewDesc(''); setNewCover(''); setNewUrl(''); setSnackbar('Товар опубликован!'); }}>Опубликовать</Button></Div>
            </Group>
            <Group header={<Header>Промокоды ({db.promos.length})</Header>}>
              <Div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><div style={{ flex: 1, minWidth: 120 }}><Input value={promoCode} onChange={e => setPromoCode(e.target.value)} placeholder="Код (VIP20)" /></div><Input type="number" value={promoPercent} onChange={e => setPromoPercent(e.target.value)} style={{ width: 65, flexShrink: 0 }} /><Button size="m" style={goldBtn} onClick={async () => { if (!promoCode.trim()) return; await syncDb('add_promo', { code: promoCode.trim().toUpperCase(), discountPercent: Number(promoPercent) || 10 }); setPromoCode(''); setSnackbar('Промокод создан!'); }}>Создать</Button></Div>
              {db.promos.map(c => <SimpleCell key={c.code} subtitle={`Скидка ${c.discountPercent}%`} after={<Button mode="tertiary" before={<Icon24DeleteOutline />} onClick={() => syncDb('del_promo', { code: c.code })} />}><span style={{ color: '#D4AF37', fontWeight: 700 }}>{c.code}</span></SimpleCell>)}
            </Group>
            {db.products.length > 0 && <Group header={<Header>Управление товарами ({db.products.length})</Header>}>{db.products.map(item => <SimpleCell key={item.id} subtitle={`${item.price} ₽ • ${item.category}`} after={<Button mode="secondary" before={<Icon24DeleteOutline />} onClick={() => { syncDb('del_product', { id: item.id }); setSnackbar('Товар удалён'); }}>Удалить</Button>}><span style={{ color: '#FFF', fontWeight: 600 }}>{item.title}</span></SimpleCell>)}</Group>}
          </>) : <Div><Text>Доступ только для владельца.</Text></Div>}<div style={{ height: 160 }} />
        </Panel>
        <Panel id="help" style={{ background: '#0B0D12' }}>
          <PanelHeader>Правила и документы</PanelHeader>
          <Group><Div><div style={{ ...luxCard, padding: 18 }}><Title level="3" style={{ color: '#D4AF37' }}>Пользовательское соглашение</Title><Text style={{ marginTop: 8, color: '#D1D5DB', lineHeight: 1.5 }}>Оплата через VK Pay. Доступ открывается автоматически после оплаты во вкладке «Сейф».</Text><Title level="3" style={{ marginTop: 16, color: '#D4AF37' }}>Конфиденциальность</Title><Text style={{ marginTop: 8, color: '#D1D5DB', lineHeight: 1.5 }}>Используется только ID ВКонтакте для привязки покупок.</Text><div style={{ marginTop: 16 }}><Button size="m" style={goldBtn} onClick={() => bridge.send('VKWebAppShare').catch(() => {})}>Поделиться приложением</Button></div></div></Div></Group><div style={{ height: 160 }} />
        </Panel>
      </View>
      <Tabbar style={{ background: '#11141D', borderTop: '1px solid rgba(212,175,55,0.25)' }}>
        <TabbarItem selected={activeTab === 'store'} onClick={() => setActiveTab('store')} label="Витрина"><Icon28StorefrontOutline /></TabbarItem>
        <TabbarItem selected={activeTab === 'purchases'} onClick={() => setActiveTab('purchases')} label="Сейф"><Icon28ShoppingCartOutline /></TabbarItem>
        <TabbarItem selected={activeTab === 'admin'} onClick={() => setActiveTab('admin')} label="Владелец"><Icon28SettingsOutline /></TabbarItem>
        <TabbarItem selected={activeTab === 'help'} onClick={() => setActiveTab('help')} label="Правила"><Icon28HelpCircleOutline /></TabbarItem>
      </Tabbar></SplitCol></SplitLayout>
      {snackbar && <Snackbar onClosed={() => setSnackbar(null)}>{snackbar}</Snackbar>}
    </AppRoot>
  );
}
