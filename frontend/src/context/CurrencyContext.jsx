import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';
import { formatMoney } from '../utils/format';

const CurrencyContext = createContext();

const DEFAULT_RATES = { USD: 1, INR: 84.5, EUR: 0.92, GBP: 0.79, JPY: 154.2, CAD: 1.39, AUD: 1.54 };

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState(() => localStorage.getItem('lf_currency') || 'USD');
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [source, setSource] = useState('fallback');

  useEffect(() => {
    api
      .get('/currency/rates?base=USD')
      .then((res) => {
        if (res.data?.data?.rates) {
          setRates(res.data.data.rates);
          setSource(res.data.data.source || 'live');
        }
      })
      .catch(() => {});
  }, []);

  const changeCurrency = useCallback((code) => {
    setCurrency(code);
    localStorage.setItem('lf_currency', code);
  }, []);

  const format = useCallback(
    (amountUsd) => formatMoney(amountUsd, currency, rates),
    [currency, rates]
  );

  return (
    <CurrencyContext.Provider value={{ currency, changeCurrency, rates, source, format }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
