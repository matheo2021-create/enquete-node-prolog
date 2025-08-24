% enquete.pl


:- module(enquete, [
    verdict/3,
    api_verdict/2,
    find_reasons/3,
    reason/3
]).

% Permettre d'ajouter/retraire dynamiquement des faits si nécessaire
:- dynamic suspect/1, crime_type/1.
:- dynamic has_motive/2, was_near_crime_scene/2, has_fingerprint_on_weapon/2.
:- dynamic has_bank_transaction/2, owns_fake_identity/2, eyewitness_identification/2.
:- dynamic dna_match/2, has_alibi/2.

% --- Charger les faits (si le fichier existe) ---
:- ( exists_file('prolog/facts.pl')
   -> consult('prolog/facts.pl')
   ;  ( exists_file('facts.pl') -> consult('facts.pl') ; true )
   ).

% -----------------------------
% RÈGLES DE DÉTERMINATION
% -----------------------------
% Assassinat : nécessite au moins mobile + présence + (empreinte ou témoin ou ADN)
is_guilty(Suspect, assassinat) :-
    has_motive(Suspect, assassinat),
    was_near_crime_scene(Suspect, assassinat),
    ( has_fingerprint_on_weapon(Suspect, assassinat)
    ; eyewitness_identification(Suspect, assassinat)
    ; dna_match(Suspect, assassinat)
    ),
    \+ has_alibi(Suspect, assassinat).

% Vol : mobile + présence + empreinte
is_guilty(Suspect, vol) :-
    has_motive(Suspect, vol),
    was_near_crime_scene(Suspect, vol),
    has_fingerprint_on_weapon(Suspect, vol),
    \+ has_alibi(Suspect, vol).

% Escroquerie : mobile + transaction bancaire ou fausse identité
is_guilty(Suspect, escroquerie) :-
    has_motive(Suspect, escroquerie),
    ( has_bank_transaction(Suspect, escroquerie)
    ; owns_fake_identity(Suspect, escroquerie)
    ),
    \+ has_alibi(Suspect, escroquerie).

% -----------------------------
% DÉTECTION AUTOMATIQUE DES SUSPECTS ET TYPES DE CRIMES
% -----------------------------


suspect(S) :-
    has_motive(S, _);
    was_near_crime_scene(S, _);
    has_fingerprint_on_weapon(S, _);
    has_bank_transaction(S, _);
    owns_fake_identity(S, _);
    eyewitness_identification(S, _);
    dna_match(S, _);
    has_alibi(S, _).

crime_type(C) :-
    has_motive(_, C);
    was_near_crime_scene(_, C);
    has_fingerprint_on_weapon(_, C);
    has_bank_transaction(_, C);
    owns_fake_identity(_, C);
    eyewitness_identification(_, C);
    dna_match(_, C);
    has_alibi(_, C).

% -----------------------------
% ANALYSE DES RAISONS
% -----------------------------
find_reasons(Suspect, Crime, Reasons) :-
    findall(R, reason(Suspect, Crime, R), Reasons).

reason(S, C, has_motive) :- has_motive(S, C).
reason(S, C, near_scene) :- was_near_crime_scene(S, C).
reason(S, C, fingerprint) :- has_fingerprint_on_weapon(S, C).
reason(S, C, eyewitness) :- eyewitness_identification(S, C).
reason(S, C, dna) :- dna_match(S, C).
reason(S, C, bank_transaction) :- has_bank_transaction(S, C).
reason(S, C, fake_identity) :- owns_fake_identity(S, C).
reason(S, C, alibi) :- has_alibi(S, C).

% -----------------------------
% API PRINCIPALE POUR NODE / UTILISATION CLI
% -----------------------------
% verdict(Suspect, Crime, Result)
% Result = guilty | not_guilty | not_guilty_alibi | error_unknown_suspect | error_unknown_crime
verdict(S, C, R) :-
    ( \+ suspect(S) -> R = error_unknown_suspect
    ; \+ crime_type(C) -> R = error_unknown_crime
    ; find_reasons(S, C, Reasons),
      ( member(alibi, Reasons) -> R = not_guilty_alibi
      ; ( is_guilty(S, C) -> R = guilty ; R = not_guilty )
      )
    ).

% Pour tester rapidement en console Prolog
% Exemple : ?- api_verdict(john, vol).
api_verdict(S, C) :-
    verdict(S, C, R),
    format("Verdict for ~w in ~w: ~w~n", [S, C, R]).
