import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Heart, DollarSign, CheckCircle } from 'lucide-react';

interface Donation {
  id: string;
  amount: number;
  currency: string;
  message: string | null;
  created_at: string;
}

export default function Donations() {
  const { user } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [donationData, setDonationData] = useState({
    amount: '',
    message: '',
  });
  const [totalRaised, setTotalRaised] = useState(0);

  useEffect(() => {
    loadDonations();
  }, []);

  const loadDonations = async () => {
    setLoading(true);

    const { data } = await supabase
      .from('donations')
      .select('*')
      .eq('status', 'completed')
      .order('created_at', { ascending: false });

    if (data) {
      setDonations(data);
      const total = data.reduce((sum, d) => sum + Number(d.amount), 0);
      setTotalRaised(total);
    }

    setLoading(false);
  };

  const handleDonateClick = () => {
    setShowDonateModal(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          Support Pastor's Circle
        </h2>
        <p className="text-slate-600">
          Help us maintain and grow this community for pastors
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl shadow-lg p-8 text-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <Heart className="w-8 h-8" />
            </div>
            <div>
              <p className="text-sm text-slate-300">Total Raised</p>
              <p className="text-3xl font-bold">
                ${totalRaised.toLocaleString()}
              </p>
            </div>
          </div>
          <p className="text-slate-300 text-sm leading-relaxed mb-6">
            Your generous donations help us provide resources, support, and
            community for pastors worldwide.
          </p>
          <button
            onClick={handleDonateClick}
            className="w-full bg-white text-slate-900 py-3 rounded-lg font-medium hover:bg-slate-100 transition flex items-center justify-center gap-2"
          >
            <Heart className="w-5 h-5" />
            Make a Donation
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Why Support Us?
          </h3>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <span className="text-slate-700 text-sm">
                Maintain secure forums and discussion spaces
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <span className="text-slate-700 text-sm">
                Develop new features and resources
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <span className="text-slate-700 text-sm">
                Support mentorship programs
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <span className="text-slate-700 text-sm">
                Provide free access to all pastors
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">
          Recent Donations
        </h3>

        {donations.length === 0 ? (
          <p className="text-center text-slate-600 py-8">
            No donations yet. Be the first to support!
          </p>
        ) : (
          <div className="space-y-3">
            {donations.slice(0, 10).map((donation) => (
              <div
                key={donation.id}
                className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <DollarSign className="w-5 h-5 text-green-700" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">
                      ${Number(donation.amount).toFixed(2)}
                    </p>
                    {donation.message && (
                      <p className="text-sm text-slate-600 italic">
                        "{donation.message}"
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-sm text-slate-500">
                  {formatDate(donation.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showDonateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-slate-900 mb-4">
              Stripe Integration Required
            </h3>
            <div className="space-y-4 mb-6">
              <p className="text-slate-700">
                To accept donations, you'll need to integrate Stripe for secure payment processing.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-sm text-slate-700 mb-2">
                  <strong>Steps to enable donations:</strong>
                </p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-slate-600">
                  <li>Create a Stripe account at stripe.com</li>
                  <li>Get your API keys from the Stripe Dashboard</li>
                  <li>Configure the payment integration</li>
                </ol>
              </div>
              <p className="text-sm text-slate-600">
                For detailed setup instructions, visit:{' '}
                <a
                  href="https://bolt.new/setup/stripe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-900 font-medium hover:underline"
                >
                  https://bolt.new/setup/stripe
                </a>
              </p>
            </div>
            <button
              onClick={() => setShowDonateModal(false)}
              className="w-full px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
