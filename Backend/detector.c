#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>

/* Windows export decorator */
#ifdef _WIN32
    #define EXPORT __declspec(dllexport)
#else
    #define EXPORT __attribute__((visibility("default")))
#endif

#define TABLE_SIZE 1000
#define MAX_WORD_LENGTH 50
#define MIN_WORD_LENGTH 3

typedef struct Node {
    char* word;
    int count;
    struct Node* next;
} Node;

typedef struct Match {
    char* phrase;
    int start1;
    int end1;
    int start2;
    int end2;
} Match;

Node* hashTable[TABLE_SIZE];
Match* matches[1000];
int match_count = 0;

unsigned int hash(const char* str) {
    unsigned int hash = 0;
    for (int i = 0; str[i]; i++) {
        hash = 31 * hash + tolower(str[i]);
    }
    return hash % TABLE_SIZE;
}

void insert(const char* word) {
    if (strlen(word) < MIN_WORD_LENGTH) return;

    unsigned int idx = hash(word);
    Node* head = hashTable[idx];
    for (Node* curr = head; curr; curr = curr->next) {
        if (strcasecmp(curr->word, word) == 0) {
            curr->count++;
            return;
        }
    }
    Node* newNode = (Node*)malloc(sizeof(Node));
    newNode->word = strdup(word);
    newNode->count = 1;
    newNode->next = head;
    hashTable[idx] = newNode;
}

void clear_table() {
    for (int i = 0; i < TABLE_SIZE; i++) {
        Node* curr = hashTable[i];
        while (curr) {
            Node* temp = curr;
            curr = curr->next;
            free(temp->word);
            free(temp);
        }
        hashTable[i] = NULL;
    }
}

int word_in_table(const char* word) {
    if (strlen(word) < MIN_WORD_LENGTH) return 0;

    unsigned int idx = hash(word);
    Node* curr = hashTable[idx];
    while (curr) {
        if (strcasecmp(curr->word, word) == 0) return 1;
        curr = curr->next;
    }
    return 0;
}

void add_match(const char* phrase, int s1, int e1, int s2, int e2) {
    if (match_count >= 1000) return;

    Match* m = (Match*)malloc(sizeof(Match));
    m->phrase = strdup(phrase);
    m->start1 = s1;
    m->end1 = e1;
    m->start2 = s2;
    m->end2 = e2;
    matches[match_count++] = m;
}

void clear_matches() {
    for (int i = 0; i < match_count; i++) {
        free(matches[i]->phrase);
        free(matches[i]);
    }
    match_count = 0;
}

float basic_compare(const char* text1, const char* text2) {
    clear_table();

    // Tokenize text1
    char* t1 = strdup(text1);
    char* token = strtok(t1, " \t\n\r,.!?;:");
    while (token) {
        insert(token);
        token = strtok(NULL, " \t\n\r,.!?;:");
    }
    free(t1);

    // Tokenize text2 and count matches
    char* t2 = strdup(text2);
    token = strtok(t2, " \t\n\r,.!?;:");
    int total = 0, matches = 0;
    while (token) {
        total++;
        if (word_in_table(token)) matches++;
        token = strtok(NULL, " \t\n\r,.!?;:");
    }
    free(t2);

    return (total > 0) ? ((float)matches / total * 100) : 0.0f;
}

void find_common_phrases(const char* text1, const char* text2, int min_phrase_length) {
    clear_matches();

    int len1 = strlen(text1);

    // Simple sliding window approach
    for (int i = 0; i < len1; i++) {
        for (int j = i + min_phrase_length; j < len1 && j < i + 50; j++) {
            char phrase[MAX_WORD_LENGTH] = {0};
            strncpy(phrase, text1 + i, j - i);
            phrase[j - i] = '\0'; // ensure null-termination

            char* found = strstr(text2, phrase);
            if (found && strlen(phrase) >= min_phrase_length) {
                int pos = found - text2;
                add_match(phrase, i, j, pos, pos + (j - i));
            }
        }
    }
}

/* Modified exported functions with Windows support */
EXPORT float compare(const char* text1, const char* text2) {
    return basic_compare(text1, text2);
}

EXPORT char* compare_detailed(const char* text1, const char* text2) {
    float similarity = basic_compare(text1, text2);
    find_common_phrases(text1, text2, 5);

    // Create JSON string with results
    char* json = malloc(10000);
    if (!json) return NULL;

    sprintf(json, "{\"similarity\":%.2f,\"matches\":[", similarity);

    for (int i = 0; i < match_count; i++) {
        char match[500];
        sprintf(match, "{\"phrase\":\"%s\",\"positions\":{\"text1\":[%d,%d],\"text2\":[%d,%d]}}",
                matches[i]->phrase, matches[i]->start1, matches[i]->end1,
                matches[i]->start2, matches[i]->end2);
        strcat(json, match);
        if (i < match_count - 1) strcat(json, ",");
    }
    strcat(json, "]}");

    return json;
}
