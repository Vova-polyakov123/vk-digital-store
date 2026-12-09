import React, { useEffect, useState } from 'react';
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
