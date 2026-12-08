import React, { useEffect, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import {
  AppRoot, SplitLayout, SplitCol, View, Panel, PanelHeader, Group, Header,
  CardGrid, Card, Div, Button, Tabbar, TabbarItem, Search, Tabs, TabsItem,
  SimpleCell, Title, Text, Caption, FormItem, Input, Textarea, Snackbar, Badge
} from '@vkontakte/vkui';
import {
  Icon28StorefrontOutline, Icon28ShoppingCartOutline,
  Icon28SettingsOutline, Icon28HelpCircleOutline, Icon24DownloadOutline
} from '@vkontakte/icons';

interface Product {
  id: string;
  title: string;
  category: string;
  description: string;
  format: string;
  size: string;
  price: number;
  fileUrl: string;
}

interface Purchase {
  orderId: string;
  product: Product;
  date: string;
  token: string;
}

const DEFAULT_PRODUCTS: Product[] = [
  { id: '1', title: 'Гайд: Продвижение ВКонтакте с нуля', category: 'Гайды', description: 'Пошаговая инструкция по настройке сообщества и первым продажам.', format: 'PDF', size: '4.2 МБ', price: 490, fileUrl: '' },
  { id: '2', title: 'Пак из 25 пресетов для Reels и Клипов', category: 'Пресеты', description: 'Киношная цветокоррекция в один клик для CapCut и Premiere Pro.', format: 'ZIP', size: '18.5 МБ', price: 790, fileUrl: '' },
  { id: '3', title: 'Чек-лист запуска цифрового продукта', category: 'Чек-листы', description: '50 пунктов проверки перед стартом продаж.', format: 'PDF', size: '1.8 МБ', price: 290, fileUrl: '' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'store' | 'purchases' | 'admin' | 'help'>('store');
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('vk_store_products');
    return saved ? JSON.parse(saved) : DEFAULT_PRODUCTS;
  });
  const [purchases, setPurchases] = useState<Purchase[]>(() => {
    const saved = localStorage.getItem('vk_store_purchases');
    return saved ? JSON.parse(saved) : [];
  });
  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');
  const [userId, setUserId] = useState<number>(0);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Гайды');
  const [newDesc, setNewDesc] = useState('');
  const [newFormat, setNewFormat] = useState('PDF');
  const [newPrice, setNewPrice] = useState('390');
  const [newUrl, setNewUrl] = useState('');
  useEffect(() => { bridge.send('VKWebAppGetUserInfo').then(u => setUserId(u.id)).catch(() => {}); }, []);
  useEffect(() => { localStorage.setItem('vk_store_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('vk_store_purchases', JSON.stringify(purchases)); }, [purchases]);

  const handleBuy = async (product: Product) => {
    try {
      const resp = await fetch('/api/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, title: product.title, amount: product.price, vkUserId: userId })
      });
      const payData = await resp.json();
      if (payData.mode === 'live') {
        const appId = Number(import.meta.env.VITE_VK_APP_ID || 0);
        const result: any = await bridge.send('VKWebAppOpenPayForm', {
          app_id: appId, action: 'pay-to-service',
          params: { amount: payData.amount, description: payData.description, data: payData.data, merchant_id: payData.merchant_id, sign: payData.sign }
        });
        if (!result?.status) return;
      }
      setPurchases([{ orderId: payData.orderId || `ord_${Date.now()}`, product, date: new Date().toLocaleDateString('ru-RU'), token: `tok_${Date.now()}` }, ...purchases]);
      setSnackbar(`Оплачено! «${product.title}» добавлен в Мои покупки`);
      setActiveTab('purchases');
    } catch { setSnackbar('Оплата отменена или возникла ошибка'); }
  };

  const handleAddProduct = () => {
    if (!newTitle.trim()) return;
    setProducts([{ id: Date.now().toString(), title: newTitle, category: newCat, description: newDesc || 'Цифровой материал.', format: newFormat, size: '5.0 МБ', price: Number(newPrice) || 100, fileUrl: newUrl }, ...products]);
    setNewTitle(''); setNewDesc(''); setNewUrl('');
    setSnackbar('Товар добавлен на витрину');
  };

  const filtered = products.filter(p => (category === 'Все' || p.category === category) && p.title.toLowerCase().includes(search.toLowerCase()));
  const adminEnvId = Number(import.meta.env.VITE_ADMIN_VK_ID || 0);
  const isAdmin = !adminEnvId || userId === adminEnvId || userId === 0;

  return (
    <AppRoot>
      <SplitLayout>
        <SplitCol>
          <View activePanel={activeTab}>
            <Panel id="store">
              <PanelHeader>Цифровой Маркет</PanelHeader>
              <Group>
                <Search value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск..." />
                <Tabs>{['Все', 'Гайды', 'Чек-листы', 'Пресеты'].map(c => <TabsItem key={c} selected={category === c} onClick={() => setCategory(c)}>{c}</TabsItem>)}</Tabs>
              </Group>
              <Group header={<Header mode="secondary">Каталог ({filtered.length})</Header>}>
                <CardGrid size="l">
                  {filtered.map(item => (
                    <Card key={item.id} mode="shadow">
                      <Div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><Badge mode="prominent">{item.category}</Badge><Caption>{item.format} • {item.size}</Caption></div>
                        <Title level="3" style={{ marginTop: 8 }}>{item.title}</Title>
                        <Text style={{ marginTop: 6, color: 'var(--vkui--color_text_secondary)' }}>{item.description}</Text>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                          <Title level="2">{item.price} ₽</Title>
                          <Button size="m" onClick={() => handleBuy(item)}>Купить через VK Pay</Button>
                        </div>
                      </Div>
                    </Card>
                  ))}
                </CardGrid>
              </Group>
              <div style={{ height: 60 }} />
            </Panel>
            <Panel id="purchases">
              <PanelHeader>Мои покупки</PanelHeader>
              <Group header={<Header mode="secondary">Купленные материалы ({purchases.length})</Header>}>
                {purchases.length === 0 ? <Div><Text>У вас пока нет покупок.</Text></Div> : purchases.map(p => (
                  <SimpleCell key={p.orderId} subtitle={`Куплено: ${p.date} • ${p.product.format}`} after={<Button size="s" before={<Icon24DownloadOutline />} onClick={() => p.product.fileUrl ? window.open(`/api/download?token=${p.token}&fileUrl=${encodeURIComponent(p.product.fileUrl)}`, '_blank') : setSnackbar('Файл готов')}>Скачать</Button>}>{p.product.title}</SimpleCell>
                ))}
              </Group>
            </Panel>
            <Panel id="admin">
              <PanelHeader>Управление магазином</PanelHeader>
              {isAdmin ? (
                <Group header={<Header mode="secondary">Добавить товар</Header>}>
                  <FormItem top="Название"><Input value={newTitle} onChange={e => setNewTitle(e.target.value)} /></FormItem>
                  <FormItem top="Категория"><Input value={newCat} onChange={e => setNewCat(e.target.value)} /></FormItem>
                  <FormItem top="Описание"><Textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} /></FormItem>
                  <FormItem top="Формат"><Input value={newFormat} onChange={e => setNewFormat(e.target.value)} /></FormItem>
                  <FormItem top="Цена (руб.)"><Input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} /></FormItem>
                  <FormItem top="Ссылка на файл"><Input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="https://..." /></FormItem>
                  <Div><Button size="l" stretched onClick={handleAddProduct}>Опубликовать</Button></Div>
                </Group>
              ) : <Div><Text>Доступ только для администратора.</Text></Div>}
              <div style={{ height: 60 }} />
            </Panel>
            <Panel id="help">
              <PanelHeader>Помощь и документы</PanelHeader>
              <Group>
                <Div>
                  <Title level="3">Пользовательское соглашение (Оферта)</Title>
                  <Text style={{ marginTop: 8 }}>Оплата цифровых товаров осуществляется через VK Pay. Выдача файла происходит автоматически после оплаты.</Text>
                  <Title level="3" style={{ marginTop: 16 }}>Политика конфиденциальности</Title>
                  <Text style={{ marginTop: 8 }}>Приложение использует только ID пользователя ВКонтакте для привязки покупок.</Text>
                  <div style={{ marginTop: 16 }}><Button mode="secondary" onClick={() => bridge.send('VKWebAppShare').catch(() => {})}>Поделиться приложением</Button></div>
                </Div>
              </Group>
            </Panel>
          </View>
          <Tabbar>
            <TabbarItem selected={activeTab === 'store'} onClick={() => setActiveTab('store')} text="Витрина"><Icon28StorefrontOutline /></TabbarItem>
            <TabbarItem selected={activeTab === 'purchases'} onClick={() => setActiveTab('purchases')} text="Покупки"><Icon28ShoppingCartOutline /></TabbarItem>
            <TabbarItem selected={activeTab === 'admin'} onClick={() => setActiveTab('admin')} text="Админка"><Icon28SettingsOutline /></TabbarItem>
            <TabbarItem selected={activeTab === 'help'} onClick={() => setActiveTab('help')} text="Помощь"><Icon28HelpCircleOutline /></TabbarItem>
          </Tabbar>
        </SplitCol>
      </SplitLayout>
      {snackbar && <Snackbar onClose={() => setSnackbar(null)}>{snackbar}</Snackbar>}
    </AppRoot>
  );
}
