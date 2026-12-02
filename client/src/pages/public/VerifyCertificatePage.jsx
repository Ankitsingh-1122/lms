import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Download, Search, ShieldCheck, XCircle } from 'lucide-react';
import api from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { BorderBeam } from '../../components/magicui/BorderBeam';
import { DotPattern } from '../../components/magicui/DotPattern';
import { BlurFade } from '../../components/magicui/BlurFade';

export function VerifyCertificatePage() {
  const { certificateId } = useParams();
  const navigate = useNavigate();
  const [lookupId, setLookupId] = useState(certificateId || 'SLMS-2026-DEMO01');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['verify-cert', certificateId],
    queryFn: async () => (await api.get(`/commerce/certificates/verify/${certificateId}`)).data,
    enabled: Boolean(certificateId),
    retry: false,
  });

  const cert = data?.certificate;

  const handleLookup = (e) => {
    e.preventDefault();
    if (lookupId.trim()) {
      navigate(`/verify/${lookupId.trim().toUpperCase()}`);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <DotPattern className="opacity-30 lab-bg" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8 relative z-10">
        <BlurFade>
          <div className="text-center space-y-2">
            <Badge variant="emerald" className="px-3 py-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Public Credential Verification
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Verify SmartLMS Certificate
            </h1>
            <p className="text-sm text-muted-foreground">
              Enter any SmartLMS Verification ID (for example <code className="font-mono text-indigo-500">SLMS-2026-DEMO01</code>) to validate authenticity.
            </p>
          </div>
        </BlurFade>

        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Enter Certificate ID..."
              className="w-full h-11 pl-10 pr-4 rounded-xl text-sm font-mono uppercase bg-card border border-border"
            />
          </div>
          <Button type="submit" size="lg">Verify</Button>
        </form>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">Validating credential...</div>
        ) : isError || !cert ? (
          <div className="p-8 rounded-2xl border border-rose-500/30 bg-rose-500/5 text-center space-y-2">
            <XCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="font-semibold text-rose-500">Certificate Not Found</h3>
            <p className="text-xs text-muted-foreground">
              No valid credential matched ID &ldquo;{certificateId}&rdquo;. Please verify the code and try again.
            </p>
          </div>
        ) : (
          <BlurFade>
            <div className="relative p-8 rounded-3xl border border-emerald-500/30 bg-card shadow-2xl space-y-6 overflow-hidden">
              <BorderBeam size={110} duration={8} colorFrom="#10b981" colorTo="#6366f1" />
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-indigo-500">{cert.certificateId}</span>
                      <Badge variant="emerald">
                        <CheckCircle2 className="w-3 h-3" /> Verified Authentic
                      </Badge>
                    </div>
                    <h2 className="text-xl font-bold mt-1">{cert.courseTitle}</h2>
                  </div>
                </div>

                <a
                  href={`${import.meta.env.VITE_API_URL || '/api'}/commerce/certificates/${cert.certificateId}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4" /> Download PDF
                  </Button>
                </a>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">Awarded To</p>
                  <p className="font-semibold mt-0.5">{cert.studentName}</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">Instructor</p>
                  <p className="font-semibold mt-0.5">{cert.instructorName}</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">Final Assessment Score</p>
                  <p className="font-semibold mt-0.5 text-emerald-500">{cert.finalScore}%</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">Issued Date</p>
                  <p className="font-semibold mt-0.5">
                    {new Date(cert.issuedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>
          </BlurFade>
        )}
      </div>
    </div>
  );
}
