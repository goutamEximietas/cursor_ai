'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    //add foreign key constraints
    await queryInterface.addConstraint('Requisitions', {
      fields: ['designation'],
      type: 'foreign key',
      name: 'fk_designation_requisitions',
      references: {
        // Reference to JobDetails table
        table: 'JobDetails',
        field: 'designation',
      },
      onDelete: 'CASCADE',
    });
  },

  async down(queryInterface: any, Sequelize: any) {
    //remove foreign key constraints
    await queryInterface.removeConstraint(
      'Requisitions',
      'fk_designation_requisitions',
    );
  },
};
