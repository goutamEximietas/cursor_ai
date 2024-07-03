'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Sources', {
      source: {
        type: Sequelize.STRING,
        primaryKey: true,
      }
    });
    await queryInterface.bulkInsert('Sources', [
      {
          source: 'HR-Recruiter has added'
      }
    ]);
    await queryInterface.addConstraint('Candidates', {
        fields: ['source'],
        type: 'foreign key',
        name: 'fk_candidates_source',
        references: {
          // Reference to JobDetails table
          table: 'Sources',
          field: 'source',
        },
        onDelete: 'CASCADE',
      });
      await queryInterface.addConstraint('Applications', {
        fields: ['source'],
        type: 'foreign key',
        name: 'fk_applications_source',
        references: {
          // Reference to JobDetails table
          table: 'Sources',
          field: 'source',
        },
        onDelete: 'CASCADE',
      });
  },
  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.removeConstraint('Candidates','fk_candidates_source');
    await queryInterface.removeConstraint('Applications','fk_applications_source');
    await queryInterface.dropTable('Sources');
},
};
