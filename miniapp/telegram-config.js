export const telegramConfig = {
  botUsername: 'talapker_unt_bot',
  appShortName: 'test',
  botId: '9166719804',
  apiOrigin: 'https://talapker-telegram-api.talapker-kz-443c8d.workers.dev'
};

export function telegramLink(inviter='') {
  const url=`https://t.me/${telegramConfig.botUsername}/${telegramConfig.appShortName}?startapp`;
  return url+(/^tg_[a-f0-9]{32}$/.test(inviter)?'='+encodeURIComponent('ref_'+inviter):'');
}
