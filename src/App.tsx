import { useEffect, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { AppRoot, SplitLayout, SplitCol, View, Panel, PanelHeader, Group, Header, CardGrid, Card, Div, Button, Tabbar, TabbarItem, Search, Tabs, TabsItem, SimpleCell, Title, Text, Caption, FormItem, Input, Textarea, Snackbar, Avatar } from '@vkontakte/vkui';
import { Icon28StorefrontOutline, Icon28ShoppingCartOutline, Icon28SettingsOutline, Icon28HelpCircleOutline, Icon24DownloadOutline, Icon24CrownOutline, Icon24LockOpenOutline } from '@vkontakte/icons';

interface Product { id: string; title: string; category: string; description: string; perks: string[]; format: string; size: string; price: number; fileUrl: string; }
interface Purchase { orderId: string; product: Product; date: string; token: string; }

const DEFAULT_PRODUCTS: Product[] = [
  { id: '1', title: 'Private Club: Масштабирование ВК', category: 'Гайды', description: 'Закрытая стратегия автоворонок и монетизации премиум-аудитории.', perks: ['Личная система трафика', 'Шаблоны прогревов', '15 кейсов'], format: 'PDF • VIP', size: '12.4 МБ', price: 4900, fileUrl: '' },
  { id: '2', title: 'Cinema Gold LUTs & Presets Pack', category: 'Пресеты', description: 'Авторская цветокоррекция уровня голливудского продакшена.', perks: ['35 эксклюзивных LUT', 'Настройка света', 'Рендер 4K'], format: 'ZIP • Pro', size: '64.0 МБ', price: 7900, fileUrl: '' },
  { id: '3', title: 'Архитектура запуска на миллион', category: 'Чек-листы', description: 'Дорожная карта упаковки и запуска цифрового продукта.', perks: ['70 точек контроля', 'Финмодель', 'Юр. чек-лист'], format: 'PDF + XLSX', size: '5.8 МБ', price: 2900, fileUrl: '' }
];

const goldBtn = { background: 'linear-gradient(135deg, #F5E6AD 0%, #D4AF37 50%, #9E7314 100%)', color: '#0B0D12', fontWeight: 700, border: 'none', boxShadow: '0 4px 20px rgba(212, 175, 55, 0.35)' };
const luxCard = { background: 'linear-gradient(145deg, rgba(26, 30, 41, 0.95) 0%, rgba(13, 16, 23, 0.98) 100%)', border: '1px solid rgba(212, 175, 55, 0.35)', borderRadius: 16, boxShadow: '0 10px 30px rgba(0, 0, 0, 0.6)' };
export default function App() {
  const [activeTab, setActiveTab] = useState<'store' | 'purchases' | 'admin' | 'help'>('store');
  const [products, setProducts] = useState<Product[]>(() => JSON.parse(localStorage.getItem('vk_lux_products') || 'null') || DEFAULT_PRODUCTS);
  const [purchases, setPurchases] = useState<Purchase[]>(() => JSON.parse(localStorage.getItem('vk_lux_purchases') || '[]'));
  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');
  const [user, setUser] = useState<{ id: number; name: string; photo: string }>({ id: 0, name: 'VIP Гость', photo: '' });
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Гайды');
  const [newDesc, setNewDesc] = useState('');
  const [newFormat, setNewFormat] = useState('PDF • VIP');
  const [newPrice, setNewPrice] = useState('3900');
  const [newUrl, setNewUrl] = useState('');

  useEffect(() => { bridge.send('VKWebAppGetUserInfo').then(u => setUser({ id: u.id, name: `${u.first_name} ${u.last_name}`, photo: u.photo_100 })).catch(() => {}); }, []);
  useEffect(() => { localStorage.setItem('vk_lux_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('vk_lux_purchases', JSON.stringify(purchases)); }, [purchases]);

  const handleBuy = async (product: Product) => {
    try {
      const resp = await fetch('/api/create-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product.id, title: product.title, amount: product.price, vkUserId: user.id }) });
      const payData = await resp.json();
      if (payData.mode === 'live') {
        const result: any = await (bridge.send as any)('VKWebAppOpenPayForm', { app_id: Number(import.meta.env.VITE_VK_APP_ID || 0), action: 'pay-to-service', params: { amount: payData.amount, description: payData.description, data: payData.data, merchant_id: payData.merchant_id, sign: payData.sign, version: 2 } });
        if (!result?.status) return;
      }
      setPurchases([{ orderId: payData.orderId || `ord_${Date.now()}`, product, date: new Date().toLocaleDateString('ru-RU'), token: `tok_${Date.now()}` }, ...purchases]);
      setSnackbar(`Доступ открыт! «${product.title}» в вашем сейфе`);
      setActiveTab('purchases');
    } catch { setSnackbar('Оплата отменена'); }
  };

  const handleAddProduct = () => {
    if (!newTitle.trim()) return;
    setProducts([{ id: Date.now().toString(), title: newTitle, category: newCat, description: newDesc || 'Эксклюзивный актив.', perks: ['Мгновенный доступ', 'VIP поддержка'], format: newFormat, size: '10.0 МБ', price: Number(newPrice) || 1000, fileUrl: newUrl }, ...products]);
    setNewTitle(''); setNewDesc(''); setNewUrl('');
    setSnackbar('Лот добавлен в каталог');
  };

  const filtered = products.filter(p => (category === 'Все' || p.category === category) && p.title.toLowerCase().includes(search.toLowerCase()));
  const adminEnvId = Number(import.meta.env.VITE_ADMIN_VK_ID || 0);
  const isAdmin = !adminEnvId || user.id === adminEnvId || user.id === 0;
  return (
    <AppRoot style={{ background: '#0B0D12', color: '#F4F1EA', minHeight: '100vh' }}>
      <SplitLayout>
        <SplitCol>
          <View activePanel={activeTab}>
            <Panel id="store" style={{ background: '#0B0D12' }}>
              <PanelHeader>PRIVATE DIGITAL CLUB</PanelHeader>
              <Div>
                <div style={{ ...luxCard, padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar size={48} src={user.photo} style={{ border: '2px solid #D4AF37' }} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#D4AF37', fontSize: 11, fontWeight: 700, letterSpacing: 1.5 }}><Icon24CrownOutline width={16} height={16} /> PRIVATE ACCESS</div>
                      <Title level="3" style={{ color: '#FFF', marginTop: 2 }}>{user.name}</Title>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}><Caption style={{ color: '#9CA3AF' }}>В СЕЙФЕ</Caption><Title level="3" style={{ color: '#D4AF37' }}>{purchases.length} шт.</Title></div>
                </div>
              </Div>
              <Group>
                <Search value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск эксклюзивных материалов..." />
                <Tabs>{['Все', 'Гайды', 'Чек-листы', 'Пресеты'].map(c => <TabsItem key={c} selected={category === c} onClick={() => setCategory(c)}>{c}</TabsItem>)}</Tabs>
              </Group>
              <Group header={<Header>Закрытая коллекция ({filtered.length})</Header>}>
                <CardGrid size="l">
                  {filtered.map(item => (
                    <Card key={item.id} style={luxCard}>
                      <Div style={{ padding: 20 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ background: 'rgba(212,175,55,0.15)', color: '#F3E5AB', border: '1px solid rgba(212,175,55,0.4)', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{item.category.toUpperCase()}</span>
                          <Caption style={{ color: '#9CA3AF' }}>{item.format} • {item.size}</Caption>
                        </div>
                        <Title level="2" style={{ marginTop: 12, color: '#FFF' }}>{item.title}</Title>
                        <Text style={{ marginTop: 8, color: '#B0B7C3' }}>{item.description}</Text>
                        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>{item.perks?.map((perk, idx) => <span key={idx} style={{ fontSize: 11, color: '#D4AF37', background: 'rgba(255,255,255,0.04)', padding: '4px 8px', borderRadius: 8 }}>✦ {perk}</span>)}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                          <div><Caption style={{ color: '#9CA3AF' }}>СТОИМОСТЬ</Caption><Title level="2" style={{ color: '#F5E6AD' }}>{item.price.toLocaleString('ru-RU')} ₽</Title></div>
                          <Button size="l" style={goldBtn} before={<Icon24LockOpenOutline />} onClick={() => handleBuy(item)}>Оплатить VK Pay</Button>
                        </div>
                      </Div>
                    </Card>
                  ))}
                </CardGrid>
              </Group>
              <div style={{ height: 70 }} />
            </Panel>
            <Panel id="purchases" style={{ background: '#0B0D12' }}>
              <PanelHeader>Личный сейф</PanelHeader>
              <Group header={<Header>Ваши активы ({purchases.length})</Header>}>
                {purchases.length === 0 ? <Div><Text style={{ color: '#9CA3AF' }}>В сейфе пока пусто.</Text></Div> : purchases.map(p => (
                  <Div key={p.orderId}><div style={{ ...luxCard, padding: 14 }}><SimpleCell subtitle={`Куплено: ${p.date} • ${p.product.format}`} after={<Button size="m" style={goldBtn} before={<Icon24DownloadOutline />} onClick={() => p.product.fileUrl ? window.open(`/api/download?token=${p.token}&fileUrl=${encodeURIComponent(p.product.fileUrl)}`, '_blank') : setSnackbar('Доступ открыт!')}>Скачать</Button>}><span style={{ color: '#FFF', fontWeight: 600 }}>{p.product.title}</span></SimpleCell></div></Div>
                ))}
              </Group>
            </Panel>
            <Panel id="admin" style={{ background: '#0B0D12' }}>
              <PanelHeader>Кабинет владельца</PanelHeader>
              {isAdmin ? (
                <Group header={<Header>Новый VIP-лот</Header>}>
                  <FormItem top="Название"><Input value={newTitle} onChange={e => setNewTitle(e.target.value)} /></FormItem>
                  <FormItem top="Категория"><Input value={newCat} onChange={e => setNewCat(e.target.value)} /></FormItem>
                  <FormItem top="Описание"><Textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} /></FormItem>
                  <FormItem top="Формат"><Input value={newFormat} onChange={e => setNewFormat(e.target.value)} /></FormItem>
                  <FormItem top="Цена (руб.)"><Input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} /></FormItem>
                  <FormItem top="Ссылка на файл"><Input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="https://..." /></FormItem>
                  <Div><Button size="l" stretched style={goldBtn} onClick={handleAddProduct}>Опубликовать</Button></Div>
                </Group>
              ) : <Div><Text>Доступ только для владельца.</Text></Div>}
              <div style={{ height: 70 }} />
            </Panel>
            <Panel id="help" style={{ background: '#0B0D12' }}>
              <PanelHeader>Условия и оферта</PanelHeader>
              <Group><Div><div style={{ ...luxCard, padding: 18 }}><Title level="3" style={{ color: '#D4AF37' }}>Пользовательское соглашение</Title><Text style={{ marginTop: 8, color: '#D1D5DB' }}>Оплата через VK Pay. Мгновенная выдача во вкладке «Сейф».</Text><Title level="3" style={{ marginTop: 16, color: '#D4AF37' }}>Конфиденциальность</Title><Text style={{ marginTop: 8, color: '#D1D5DB' }}>Используется только ID ВКонтакте для привязки покупок.</Text><div style={{ marginTop: 16 }}><Button size="m" style={goldBtn} onClick={() => bridge.send('VKWebAppShare').catch(() => {})}>Пригласить в клуб</Button></div></div></Div></Group>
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
