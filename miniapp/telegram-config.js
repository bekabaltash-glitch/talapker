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

// The score only personalizes the invitation. Rewards never depend on it.
export function parseFiveInvite(start,today){
  const match=/^five1_(\d{5})_([0-5])(?:_(tg_[a-f0-9]{32}))?$/.exec(start);
  if(!match)return null;
  const day=Number(match[1]);
  if(day>today||today-day>=7)return null;
  return {day,score:Number(match[2]),inviter:match[3]||''};
}

export function fiveLink(day,score,uid){
  const suffix=/^tg_[a-f0-9]{32}$/.test(uid)?'_'+uid:'';
  return telegramLink()+'=five1_'+day+'_'+score+suffix;
}
