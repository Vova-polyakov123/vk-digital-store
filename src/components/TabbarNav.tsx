import { Counter, Tabbar, TabbarItem } from '@vkontakte/vkui';
import { CircleHelp, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import type { TabId } from '../types';

interface TabbarNavProps {
  active: TabId;
  isAdmin: boolean;
  purchasesCount: number;
  onChange: (tab: TabId) => void;
}

export function TabbarNav({ active, isAdmin, purchasesCount, onChange }: TabbarNavProps) {
  return (
    <div className="tabbar-wrap">
      <Tabbar plain className="tabbar-inner" aria-label="Основная навигация">
        <TabbarItem
          selected={active === 'store'}
          onClick={() => onChange('store')}
          label="Витрина"
        >
          <Store size={22} strokeWidth={active === 'store' ? 2.2 : 1.8} />
        </TabbarItem>

        <TabbarItem
          selected={active === 'purchases'}
          onClick={() => onChange('purchases')}
          label="Мои покупки"
          indicator={
            purchasesCount > 0 ? (
              <Counter size="s" mode="primary">
                {purchasesCount}
              </Counter>
            ) : undefined
          }
        >
          <ShoppingBag size={22} strokeWidth={active === 'purchases' ? 2.2 : 1.8} />
        </TabbarItem>

        <TabbarItem selected={active === 'help'} onClick={() => onChange('help')} label="Помощь">
          <CircleHelp size={22} strokeWidth={active === 'help' ? 2.2 : 1.8} />
        </TabbarItem>

        {isAdmin && (
          <TabbarItem selected={active === 'admin'} onClick={() => onChange('admin')} label="Админ">
            <ShieldCheck size={22} strokeWidth={active === 'admin' ? 2.2 : 1.8} />
          </TabbarItem>
        )}
      </Tabbar>
    </div>
  );
}
