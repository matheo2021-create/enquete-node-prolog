% facts.pl — faits persistants (modifiable via l'API)

% Vol
has_motive(john, vol).
was_near_crime_scene(john, vol).
has_fingerprint_on_weapon(john, vol).
% john aurait un alibi pour assassinat (non relié au vol)
has_alibi(john, assassinat).

% Assassinat
has_motive(mary, assassinat).
was_near_crime_scene(mary, assassinat).
has_fingerprint_on_weapon(mary, assassinat).
eyewitness_identification(mary, assassinat).
dna_match(mary, assassinat).

% Escroquerie
has_motive(alice, escroquerie).
has_bank_transaction(alice, escroquerie).

has_bank_transaction(bruno, escroquerie).
owns_fake_identity(sophie, escroquerie).
% Sophie a un alibi pour vol
has_alibi(sophie, vol).
