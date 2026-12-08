import { useEffect, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { AppRoot, SplitLayout, SplitCol, View, Panel, PanelHeader, Group, Header, CardGrid, Card, Div, Button, Tabbar, TabbarItem, Search, Tabs, TabsItem, SimpleCell, Title, Text, Caption, FormItem, Input, Textarea, Snackbar, Avatar } from '@vkontakte/vkui';
import { Icon28StorefrontOutline, Icon28ShoppingCartOutline, Icon28SettingsOutline, Icon28HelpCircleOutline, Icon24DownloadOutline, Icon24CrownOutline, Icon24LockOpenOutline, Icon24DeleteOutline, Icon24CopyOutline } from '@vkontakte/icons';

interface Product { id: string; title: string; category: string; description: string; coverUrl: string; format: string; price: number; fileUrl: string; }
interface Promo { code: string; discountPercent: number; }
interface Purchase { orderId: string; userId: number; product: Product; paidAmount: number; date: string; token: string; }
interface Review { id: string; productId: string; userName: string; text: string; date: string; }

const goldBtn = { background: 'linear-gradient(135deg, #F5E6AD 0%, #D4AF37 50%, #9E7314 100%)', color: '#0B0D12', fontWeight: 700, border: 'none', boxShadow: '0 4px 20px rgba(212, 175, 55, 0.35)' };
const luxCard = { background: 'linear-gradient(145deg, rgba(26, 30, 41, 0.95) 0%, rgba(13, 16, 23, 0.98) 100%)', border: '1px solid rgba(212, 175, 55, 0.35)', borderRadius: 16, boxShadow: '0 10px 30px rgba(0, 0, 0, 0.6)' };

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
  const [newCat, setNewCat] = useState('Гайды');
  const [newDesc, setNewDesc] = useState('');
  const [newCover, setNewCover] = useState('');
  const [newFormat, setNewFormat] = useState('PDF');
  const [newPrice, setNewPrice] = useState('990');
  const [newUrl, setNewUrl] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('20');
  const [reviewText, setReviewText] = useState<Record<string, string>>({});

  const syncDb = async (action?: string, payload?: any) => {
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

  const applyPromo = () => {
    const found = db.promos.find(p => p.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (found) { setActivePromo(found); setSnackbar(`Промокод ${found.code} активирован (-${found.discountPercent}%)`); }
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
        if (!result?.status) return;
      }
      await syncDb('add_purchase', { orderId: payData.orderId || `ord_${Date.now()}`, userId: user.id, product, paidAmount: finalAmount, date: new Date().toLocaleDateString('ru-RU'), token: `tok_${Date.now()}`, refId });
      const groupId = Number(import.meta.env.VITE_VK_GROUP_ID || 0);
      if (groupId) bridge.send('VKWebAppAllowMessagesFromGroup', { group_id: groupId }).catch(() => {});
      setSnackbar(`Оплачено! «${product.title}» в вашем сейфе`);
      setActiveTab('purchases');
    } catch { setSnackbar('Оплата отменена'); }
  };

  const myPurchases = db.purchases.filter(p => p.userId === user.id || user.id === 0);
  const myRefs = db.referrals[String(user.id)] || 0;
  const filtered = db.products.filter(p => (category === 'Все' || p.category === category) && p.title.toLowerCase().includes(search.toLowerCase()));
  const totalRevenue = db.purchases.reduce((sum, p) => sum + (p.paidAmount || p.product.price), 0);
  const adminEnvId = Number(import.meta.env.VITE_ADMIN_VK_ID || 0);
  const isAdmin = !adminEnvId || user.id === adminEnvId || user.id === 0;
                    <Div><Button size="l" stretched style={goldBtn} onClick={async () => { if (!newTitle.trim()) return; await syncDb('add_product', { id: Date.now().toString(), title: newTitle, category: newCat, description: newDesc, coverUrl: newCover, format: newFormat, price: Number(newPrice) || 100, fileUrl: newUrl }); setNewTitle(''); setNewDesc(''); setNewCover(''); setNewUrl(''); setSnackbar('Товар опубликован для всех!'); }}>Опубликовать</Button></Div>
                  </Group>
                  <Group header={<Header>Промокоды ({db.promos.length})</Header>}>
                    <Div style={{ display: 'flex', gap: 8 }}>
                      <Input value={promoCode} onChange={e => setPromoCode(e.target.value)} placeholder="Код (VIP20)" />
                      <Input type="number" value={promoPercent} onChange={e => setPromoPercent(e.target.value)} style={{ width: 80 }} />
                      <Button size="m" style={goldBtn} onClick={async () => { if (!promoCode.trim()) return; await syncDb('add_promo', { code: promoCode.trim().toUpperCase(), discountPercent: Number(promoPercent) || 10 }); setPromoCode(''); setSnackbar('Промокод создан!'); }}>Создать</Button>
                    </Div>
                    {db.promos.map(c => <SimpleCell key={c.code} subtitle={`Скидка ${c.discountPercent}%`} after={<Button mode="tertiary" before={<Icon24DeleteOutline />} onClick={() => syncDb('del_promo', { code: c.code })} />}><span style={{ color: '#D4AF37', fontWeight: 700 }}>{c.code}</span></SimpleCell>)}
                  </Group>
                  {db.products.length > 0 && (
                    <Group header={<Header>Управление товарами ({db.products.length})</Header>}>
                      {db.products.map(item => <SimpleCell key={item.id} subtitle={`${item.price} ₽ • ${item.category}`} after={<Button mode="tertiary" before={<Icon24DeleteOutline />} onClick={() => syncDb('del_product', { id: item.id })} />}><span style={{ color: '#FFF' }}>{item.title}</span></SimpleCell>)}
                    </Group>
                  )}
                </>
              ) : <Div><Text>Доступ только для владельца.</Text></Div>}
              <div style={{ height: 70 }} />
            </Panel>
            <Panel id="help" style={{ background: '#0B0D12' }}>
              <PanelHeader>Правила и документы</PanelHeader>
              <Group><Div><div style={{ ...luxCard, padding: 18 }}><Title level="3" style={{ color: '#D4AF37' }}>Пользовательское соглашение</Title><Text style={{ marginTop: 8, color: '#D1D5DB' }}>Оплата через VK Pay. Мгновенная выдача во вкладке «Сейф».</Text><Title level="3" style={{ marginTop: 16, color: '#D4AF37' }}>Конфиденциальность</Title><Text style={{ marginTop: 8, color: '#D1D5DB' }}>Используется только ID ВКонтакте для привязки покупок.</Text><div style={{ marginTop: 16 }}><Button size="m" style={goldBtn} onClick={() => bridge.send('VKWebAppShare').catch(() => {})}>Поделиться приложением</Button></div></div></Div></Group>
            </Panel>
          </View>
          <Tabbar style={{ background: '#11141D', borderTop: '1px solid rgba(212,175,55,0.25)' }}>
            <TabbarItem selected={activeTab === 'store'} onClick={() => setActiveTab('store')} label="Витрина"><Icon28StorefrontOutline /></TabbarItem>
            <TabbarItem selected={activeTab === 'purchases'} onClick={() => setActiveTab('purchases')} label="Сейф"><Icon28ShoppingCartOutline /></TabbarItem>
            <TabbarItem selected={activeTab === 'admin'} onClick={() => setActiveTab('admin')} label="Владелец"><Icon28SettingsOutline /></TabbarItem>
            <TabbarItem selected={activeTab === 'help'} onClick={() => setActiveTab('help')} label="Правила"><Icon28HelpCircleOutline /></TabbarItem>
          </Tabbar>
        </SplitCol>
      </SplitLayout>
      {snackbar && <Snackbar onClosed={() => setSnackbar(null)}>{snackbar}</Snackbar>}
    </AppRoot>
  );
}
